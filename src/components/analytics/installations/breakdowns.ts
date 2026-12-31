import type { LanguageStats, VersionInfo } from "../../../api/analytics.api";

// Merge only stable releases. Beta, RC, development and unrecognised versions
// retain their full labels so they never inflate the stable release totals.
export const releaseSeries = (version: string) => version.replace(/^v?(\d+\.\d+)(?:\.\d+)?$/, "$1");

export const rankedVersions = (data: VersionInfo[], patches: boolean, sampleSize: number) => {
  const versions = new Map<string, VersionInfo>();
  for (const row of data) {
    const version = patches ? row.version : releaseSeries(row.version);
    const existing = versions.get(version);
    if (existing) {
      existing.installation_count += row.installation_count;
      existing.percentage += row.percentage;
    } else versions.set(version, { ...row, version });
  }
  // Version shares are rounded to two decimals by the API. Recalculate from
  // counts when the report covers the whole sample, preserving partial reports.
  if (sampleSize > 0 && data.reduce((sum, row) => sum + row.installation_count, 0) === sampleSize) {
    for (const row of versions.values()) {
      row.percentage = (100 * row.installation_count) / sampleSize;
    }
  }
  return [...versions.values()].sort((a, b) => b.installation_count - a.installation_count);
};

const languageNames = new Intl.DisplayNames("en", { type: "language" });

const languageLabel = (code: string, combine: boolean) => {
  try {
    const locale = new Intl.Locale(code.replaceAll("_", "-"));
    const tag = combine ? locale.language : locale.baseName;
    return languageNames.of(tag) ?? tag;
  } catch {
    return code || "Unknown";
  }
};

export const rankedLanguages = (data: LanguageStats[], combine: boolean) => {
  const totals = new Map<
    string,
    { id: string; label: string; count: number; percentage: number }
  >();
  for (const row of data) {
    const name = languageLabel(row.language_code, combine);
    const group = totals.get(name) ?? { id: name, label: name, count: 0, percentage: 0 };
    group.count += row.installation_count;
    group.percentage += row.percentage;
    totals.set(name, group);
  }
  return [...totals.values()].sort((a, b) => b.count - a.count);
};
