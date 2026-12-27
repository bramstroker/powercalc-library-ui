import { queryOptions } from "@tanstack/react-query";

import { fetchDownloadLinks, fetchProfileJson } from "../api/profileDetails.api";
import type { PowerProfile } from "../types/PowerProfile";

const profileKey = (profile: PowerProfile) => [profile.manufacturer.dirName, profile.modelId];

export const profileJsonQuery = (profile: PowerProfile) =>
  queryOptions({
    queryKey: ["profile-json", ...profileKey(profile)],
    queryFn: () => fetchProfileJson(profile),
  });

export const profileFilesQuery = (profile: PowerProfile) =>
  queryOptions({
    queryKey: ["profile-files", ...profileKey(profile)],
    queryFn: () => fetchDownloadLinks(profile),
  });

export const graphFilesQuery = (profile: PowerProfile) =>
  queryOptions({
    queryKey: ["profile-graph-files", ...profileKey(profile)],
    queryFn: () => fetchDownloadLinks(profile, true),
  });
