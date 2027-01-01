import {
  fetchDownloadLinks,
  fetchModelFile,
  fetchProfileJson,
  type DownloadLink,
} from "../api/profileDetails.api";
import {
  cameraVariants,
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
  // React Router times out a build-time .data request after 10 seconds.
  // Leave room to return the live-data fallback and serialize the response.
  const signal = AbortSignal.timeout(8_000);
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
  const pair = cameraVariants(profile, variants);
  const other = pair && (selected === pair.day ? pair.night : pair.day);
  const alternate = other?.url
    ? { name: other.name, config: await fetchModelFile(other.url, signal) }
    : undefined;
  // Only power inputs belong in the static route. The JSON tab fetches the original document.
  const base = Object.fromEntries(
    Object.entries(config).filter(([key]) =>
      [
        "fixed_config",
        "linear_config",
        "composite_config",
        "multi_switch_config",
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
  return { base, variants, initial, alternate, graphFiles };
};

// The build and refresh render routes serially. Reserve one of the six slots
// for the requested profile so a .data request never waits for the entire catalogue.
const snapshots = new WeakMap<PowerProfile[], ReturnType<typeof prepare>>();
const key = (profile: PowerProfile) => profile.manufacturer.dirName + "/" + profile.modelId;

const prepare = (profiles: PowerProfile[]) => {
  const results = new Map<string, Promise<ProfilePower | undefined>>();
  const pending = new Map(
    profiles.filter((p) => !p.linkedProfile && needsProfileConfig(p)).map((p) => [key(p), p]),
  );
  const deadline = AbortSignal.timeout(90_000);

  const read = (id: string) => {
    const profile = pending.get(id);
    if (!profile) return results.get(id);
    if (deadline.aborted) {
      console.warn("Profile prefetch timed out, using live details for remaining profiles");
      pending.clear();
      return undefined;
    }
    pending.delete(id);
    const result = loadProfilePower(profile).catch((error: unknown) => {
      console.warn("Using live power details for " + id, error);
      return undefined;
    });
    // Share both successes and fallbacks between linked profiles, HTML and .data.
    results.set(id, result);
    return result;
  };

  const queue = pending.keys();
  const worker = async () => {
    for (const id of queue) await read(id);
  };
  for (let i = 0; i < 5; i++) void worker();
  return read;
};

export const prerenderPower = async (profile: PowerProfile) => {
  if (!needsProfileConfig(profile)) return undefined;
  const { powerProfiles } = await queryClient.ensureQueryData(libraryQuery());
  let read = snapshots.get(powerProfiles);
  if (!read) {
    read = prepare(powerProfiles);
    snapshots.set(powerProfiles, read);
  }
  return read(profile.linkedProfile ?? key(profile));
};
