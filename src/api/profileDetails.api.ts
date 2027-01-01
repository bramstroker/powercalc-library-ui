import { API_ENDPOINTS } from "../config/api";
import type { PlotLink, PowerProfile } from "../types/PowerProfile";
import { safeProfileResourceUrl } from "../utils/externalUrls";

import type { LibraryChangesPage } from "./library.api";

export interface DownloadLink {
  url: string;
  path: string;
}

const encodedProfilePath = (profile: PowerProfile) =>
  `${encodeURIComponent(profile.manufacturer.dirName)}/${encodeURIComponent(profile.modelId)}`;

// The Device API identifies the base model by its case-sensitive directory and ID.
export const deviceJsonUrl = (profile: PowerProfile) =>
  `${API_ENDPOINTS.DEVICES}/${encodedProfilePath(profile)}`;

export const profileJsonUrl = (profile: PowerProfile) =>
  `${API_ENDPOINTS.PROFILE}/${encodedProfilePath(profile)}`;

const fetchJson = async <T>(
  url: string,
  errorMessage: string,
  signal?: AbortSignal,
): Promise<T> => {
  const response = await fetch(url, { signal, redirect: "error" });
  if (!response.ok) {
    throw new Error(`${errorMessage} (HTTP ${response.status})`);
  }
  return response.json() as Promise<T>;
};

export const fetchProfileJson = (profile: PowerProfile, signal?: AbortSignal) =>
  fetchJson<Record<string, unknown>>(
    profileJsonUrl(profile),
    `Failed to fetch profile JSON for ${profile.manufacturer.dirName}/${profile.modelId}`,
    signal,
  );

export const fetchProfileHistory = async (
  profile: PowerProfile,
  cursor: string | null,
  signal: AbortSignal,
) => {
  const url = new URL(profileJsonUrl(profile) + "/changes");
  if (cursor) url.searchParams.set("cursor", cursor);
  const page = await fetchJson<LibraryChangesPage>(
    url.href,
    "Failed to fetch profile history",
    signal,
  );
  if (!Array.isArray(page.items)) throw new Error("Invalid profile history");
  return page;
};

export const fetchModelFile = (url: string, signal: AbortSignal) => {
  const safe = safeProfileResourceUrl(url);
  if (!safe || new URL(safe).port || !safe.endsWith("/model.json"))
    throw new Error("Invalid profile URL");
  return fetchJson<Record<string, unknown>>(safe, "Failed to fetch model file", signal);
};

const safeDownloadLinks = (downloadLinks: unknown): DownloadLink[] =>
  Array.isArray(downloadLinks)
    ? downloadLinks.flatMap((link: unknown) => {
        if (!link || typeof link !== "object") return [];

        const { path, url: candidateUrl } = link as Partial<DownloadLink>;
        const url = safeProfileResourceUrl(candidateUrl);
        return url && typeof path === "string" ? [{ path, url }] : [];
      })
    : [];

export const fetchDownloadLinks = async (
  profile: PowerProfile,
  includePlots = false,
  signal?: AbortSignal,
) =>
  safeDownloadLinks(
    await fetchJson<DownloadLink[]>(
      `${API_ENDPOINTS.DOWNLOAD}/${encodedProfilePath(profile)}${includePlots ? "?includePlots=1" : ""}`,
      `Failed to fetch profile files for ${profile.manufacturer.dirName}/${profile.modelId}`,
      signal,
    ),
  );

export const subProfileLinks = (downloadLinks: DownloadLink[]) =>
  safeDownloadLinks(downloadLinks).filter(
    (link) => link.url.endsWith("model.json") && link.path !== "model.json",
  );

export const plotsFromDownloadLinks = (downloadLinks: DownloadLink[]): PlotLink[] => {
  // Prefer the vector version of a plot, falling back to the bitmap when needed.
  const byLabel = new Map<string, PlotLink & { isVector: boolean }>();

  for (const link of safeDownloadLinks(downloadLinks)) {
    const isVector = link.url.endsWith(".svg");
    if (!isVector && !link.url.endsWith(".png")) continue;

    const label = link.path.split(".")[0];
    const existing = byLabel.get(label);
    if (existing && (existing.isVector || !isVector)) continue;

    byLabel.set(label, { url: link.url, label, isVector });
  }

  return [...byLabel.values()].map(({ url, label }) => ({ url, label }));
};
