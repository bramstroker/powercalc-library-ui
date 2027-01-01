import type { PowerProfile } from "../types/PowerProfile";

import { slugifyPathSegment } from "./urlSlugs.mjs";

export const MAX_DEVICES = 4;
export const CUSTOM_COMPARISON = "/compare/custom";
export const START_COMPARING = "/?compare=select";

export const comparisonKey = (profile: PowerProfile) =>
  slugifyPathSegment(profile.manufacturer.dirName) + "/" + slugifyPathSegment(profile.modelId);

export const selectionValue = (profiles: PowerProfile[]) =>
  profiles.map(comparisonKey).join(",") || "select";

// The library index includes legacy IDs. Keep the first occurrence of each current profile.
export const resolveSelection = (value: string | null, index: Map<string, PowerProfile>) => {
  const keys = !value || value === "select" ? [] : value.split(",");
  const profiles: PowerProfile[] = [];
  for (const key of keys) {
    const profile = index.get(key);
    if (profile && !profiles.includes(profile)) profiles.push(profile);
    if (profiles.length === MAX_DEVICES) break;
  }
  return { profiles, skipped: keys.length - profiles.length };
};

export const comparisonUrl = (profiles: PowerProfile[], hours: number, differences: boolean) => {
  const params = new URLSearchParams({ compare: selectionValue(profiles) });
  if (hours !== 4) params.set("hours", String(hours));
  if (differences) params.set("differences", "1");
  return CUSTOM_COMPARISON + "?" + params;
};
