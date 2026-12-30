import { useMemo } from "react";

import { CalculationStrategy } from "../../../types/CalculationStrategy";
import type { Author, Manufacturer, ProfileSummary } from "../../../types/PowerProfile";
import { getContributorTier } from "../../../utils/contributorTier";
import { humanizeIdentifier } from "../../../utils/profilePresentation";

export type DeviceTypeCount = {
  key: string;
  count: number;
};

export type ManufacturerCount = DeviceTypeCount & {
  manufacturer: Manufacturer;
};

const countBy = <T>(items: readonly T[], keyOf: (item: T) => string): DeviceTypeCount[] => {
  const counts = new Map<string, number>();
  for (const item of items) {
    const key = keyOf(item);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([key, count]) => ({ key, count }))
    .sort((a, b) => b.count - a.count || a.key.localeCompare(b.key));
};

type UseAuthorViewModelOptions = {
  authorDetails?: Author;
  authorProfiles: ProfileSummary[];
};

export const useAuthorViewModel = ({
  authorDetails,
  authorProfiles,
}: UseAuthorViewModelOptions) => {
  const githubUsername = authorDetails?.githubUsername;
  const contributionCount = authorProfiles.length;

  const deviceTypes = useMemo(
    () => countBy(authorProfiles, (profile) => profile.deviceType),
    [authorProfiles],
  );

  const manufacturers = useMemo(() => {
    const byName = new Map<string, Manufacturer>();
    for (const profile of authorProfiles) {
      byName.set(profile.manufacturer.dirName, profile.manufacturer);
    }
    return countBy(authorProfiles, (profile) => profile.manufacturer.dirName).map((entry) => ({
      ...entry,
      manufacturer: byName.get(entry.key)!,
    }));
  }, [authorProfiles]);

  const contributorSince = useMemo(() => {
    if (authorProfiles.length === 0) return null;
    return Math.min(...authorProfiles.map((profile) => profile.createdAt.getUTCFullYear()));
  }, [authorProfiles]);

  const achievements = useMemo(() => {
    const labels: string[] = [];
    const primaryType = deviceTypes[0];
    if (primaryType && contributionCount >= 5 && primaryType.count / contributionCount >= 0.5) {
      labels.push(`${humanizeIdentifier(primaryType.key)} specialist`);
    }
    if (
      authorProfiles.filter((profile) => profile.calculationStrategy === CalculationStrategy.LUT)
        .length >= 5
    ) {
      labels.push("LUT contributor");
    }
    return labels.slice(0, 2);
  }, [authorProfiles, contributionCount, deviceTypes]);

  const impact = useMemo(
    () =>
      authorProfiles.reduce(
        (totals, profile) => ({
          reportedSensors: totals.reportedSensors + profile.usageStats.deviceCount,
          knownProfileInstallations:
            totals.knownProfileInstallations + profile.usageStats.installationCount,
        }),
        { reportedSensors: 0, knownProfileInstallations: 0 },
      ),
    [authorProfiles],
  );

  return {
    achievements,
    contributionCount,
    contributorSince,
    deviceTypes,
    displayName: authorDetails?.name.trim() || githubUsername || "Contributor",
    githubUsername,
    hasContributorTier: Boolean(getContributorTier(contributionCount)),
    ...impact,
    manufacturers,
    showBreakdowns: contributionCount >= 3,
  };
};
