import { SITE_URL } from "../../config/site";
import type { PowerProfile } from "../../types/PowerProfile";
import { profilePath } from "../../utils/urlSlugs.mjs";

export type ExportFormat = "csv" | "json";

const date = (value?: Date | null) =>
  value && Number.isFinite(value.getTime()) ? value.toISOString() : null;

// Keep the export independent of viewport, column visibility and internal fields such as emails.
const exportRow = (profile: PowerProfile) => ({
  manufacturer: profile.manufacturer.fullName,
  manufacturer_id: profile.manufacturer.dirName,
  model_id: profile.modelId,
  name: profile.name ?? null,
  device_type: profile.deviceType,
  aliases: profile.aliases,
  gtin: profile.gtin,
  color_modes: profile.colorModes,
  connectivity: profile.deviceSpecs?.connectivity ?? [],
  calculation_strategy: profile.calculationStrategy,
  standby_power_w: profile.standbyPower ?? null,
  standby_power_estimated: profile.standbyPower == null ? null : !!profile.standbyPowerEstimated,
  standby_power_on_w: profile.standbyPowerOn ?? null,
  max_load_w: profile.deviceSpecs?.maxLoadWatts ?? null,
  power_monitoring: profile.deviceSpecs?.powerMonitoring ?? null,
  metering_scope: profile.deviceSpecs?.meteringScope ?? null,
  measurement_sources: profile.measurementSources ?? [],
  max_power_w: profile.maxPower ?? null,
  typical_power_w: profile.typicalPower ?? null,
  measure_method: profile.measureMethod ?? null,
  measure_device: profile.measureDevice ?? null,
  lut_quality: profile.lutQuality?.score ?? null,
  sub_profile_count: profile.subProfileCount,
  compatible_integrations: profile.compatibleIntegrations,
  discovery_by: profile.discoveryBy ?? null,
  min_version: profile.minVersion ?? null,
  contributors: profile.authors.map((author) => author.name || author.githubUsername),
  installation_count:
    profile.usageStats.available === false ? null : profile.usageStats.installationCount,
  created_at: date(profile.createdAt),
  updated_at: date(profile.updatedAt),
  measurement_updated_at: date(profile.measurementUpdatedAt),
  profile_url: SITE_URL + profilePath(profile.manufacturer.dirName, profile.modelId),
});

type ExportRow = ReturnType<typeof exportRow>;
const csvCell = (value: ExportRow[keyof ExportRow]) => {
  if (value == null) return "";
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  const text =
    typeof value === "string"
      ? value
      : Array.isArray(value) && value.every((item) => typeof item === "string")
        ? value.join(" | ")
        : JSON.stringify(value);
  // Quoting alone does not stop spreadsheets from interpreting a label as a formula.
  const safe = /^\s*[=+@-]/u.test(text) ? "'" + text : text;
  return '"' + safe.replaceAll('"', '""') + '"';
};

export const serializeProfiles = (profiles: PowerProfile[], format: ExportFormat) => {
  const rows = profiles.map(exportRow);
  if (format === "json") return JSON.stringify(rows, null, 2);
  if (!rows.length) return "";
  const headings = Object.keys(rows[0]).join(",");
  const lines = rows.map((row) => Object.values(row).map(csvCell).join(","));
  return "\uFEFF" + [headings, ...lines, ""].join("\r\n");
};

export const downloadProfiles = (profiles: PowerProfile[], format: ExportFormat) => {
  const type = format === "json" ? "application/json" : "text/csv";
  const blob = new Blob([serializeProfiles(profiles, format)], { type: type + ";charset=utf-8" });
  const link = document.createElement("a");
  const url = URL.createObjectURL(blob);
  link.href = url;
  link.download = "powercalc-profiles." + format;
  link.click();
  // Give the browser time to start reading the download before releasing it.
  window.setTimeout(() => URL.revokeObjectURL(url), 30000);
};
