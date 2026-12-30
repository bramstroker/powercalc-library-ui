import {
  fetchDownloadLinks,
  fetchModelFile,
  fetchProfileJson,
  type DownloadLink,
} from "../api/profileDetails.api";
import {
  needsProfileConfig,
  profileVariants,
  selectVariant,
  type ProfilePower,
} from "../components/profile/profilePower";
import { libraryQuery } from "../queries/library.query";
import { queryClient } from "../queryClient";
import { CalculationStrategy } from "../types/CalculationStrategy";
import type { PowerProfile } from "../types/PowerProfile";

// A symlink (e.g. Tasmota → Shelly) can flatten all model.json paths in the
// download listing. Recover their relative paths from the resolved repository URLs.
const resolveFiles = (files: DownloadLink[]) => {
  const roots = files.filter(({ path }) => path === "model.json");
  if (roots.length < 2) return files;
  const root = roots.find(({ url }) => /\/profile_library\/[^/]+\/[^/]+\/model\.json$/u.test(url));
  if (!root) return files;
  const prefix = root.url.slice(0, root.url.lastIndexOf("/") + 1);
  return files.map(({ path, url }) => ({
    path: url.startsWith(prefix) ? decodeURIComponent(url.slice(prefix.length)) : path,
    url,
  }));
};

export const loadProfilePower = async (
  profile: PowerProfile,
): Promise<ProfilePower | undefined> => {
  const signal = AbortSignal.timeout(12_000);
  // For strips we already need the file list to resolve the preferred length.
  // Include its curves and plots in the same request for the interactive profile.
  const includeGraphs =
    profile.calculationStrategy === CalculationStrategy.LUT && profile.subProfileCount > 0;
  const files = profile.subProfileCount
    ? resolveFiles(await fetchDownloadLinks(profile, includeGraphs, signal))
    : [];
  const variants = profileVariants(files);
  if (profile.subProfileCount && !variants.length) return undefined;
  const root = files.find(({ path }) => path === "model.json");
  const config = root
    ? await fetchModelFile(root.url, signal)
    : await fetchProfileJson(profile, signal);
  const selected = selectVariant(variants, config);
  const initial = selected?.url
    ? { name: selected.name, config: await fetchModelFile(selected.url, signal) }
    : undefined;
  // Only power inputs belong in the static route. The JSON tab fetches the original document.
  const base = Object.fromEntries(
    Object.entries(config).filter(([key]) =>
      [
        "fixed_config",
        "linear_config",
        "composite_config",
        "standby_power",
        "standby_power_on",
        "typical_power",
        "typical_power_description",
        "sub_profile_select",
      ].includes(key),
    ),
  );
  const graphFiles = includeGraphs
    ? files.filter((f) => /\.(?:csv(?:\.gz)?|svg|png)$/u.test(f.path))
    : undefined;
  return { base, variants, initial, graphFiles };
};

// Both the build and hourly renderer visit routes serially. Share one bounded
// prefetch per catalogue across HTML and .data requests, outside the browser bundle.
const snapshots = new WeakMap<PowerProfile[], Promise<Map<string, ProfilePower>>>();
const key = (profile: PowerProfile) => profile.manufacturer.dirName + "/" + profile.modelId;

const prepare = async (profiles: PowerProfile[]) => {
  const results = new Map<string, ProfilePower>();
  const pending = profiles.filter((p) => !p.linkedProfile && needsProfileConfig(p)).values();
  const deadline = AbortSignal.timeout(90_000);
  const worker = async () => {
    for (const profile of pending) {
      if (deadline.aborted) {
        console.warn("Profile prefetch timed out, using live details for remaining profiles");
        return;
      }
      try {
        const data = await loadProfilePower(profile);
        if (data) results.set(key(profile), data);
      } catch (error) {
        console.warn("Using live power details for " + key(profile), error);
      }
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  return results;
};

export const prerenderPower = async (profile: PowerProfile) => {
  if (!needsProfileConfig(profile)) return undefined;
  const { powerProfiles } = await queryClient.ensureQueryData(libraryQuery());
  let batch = snapshots.get(powerProfiles);
  if (!batch) {
    batch = prepare(powerProfiles);
    snapshots.set(powerProfiles, batch);
  }
  const results = await batch;
  return results.get(profile.linkedProfile ?? key(profile));
};
