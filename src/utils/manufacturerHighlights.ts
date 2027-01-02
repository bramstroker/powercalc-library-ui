import { comparisons } from "../config/comparisons.mjs";
import { studies } from "../config/research.mjs";
import { DeviceType } from "../types/DeviceType";
import type { PowerProfile } from "../types/PowerProfile";

import { belongsToComparison, median, originalMeasurement, type ComparisonGroup } from "./energy";
import { numberFormat } from "./formatters";

// Only summarise comparable devices. A single brand can sell both lamps and always-on hubs.
const standbyGroup = ({ deviceType, deviceSpecs }: PowerProfile) => {
  const form = deviceSpecs?.formFactor;
  if (deviceType === DeviceType.LIGHT && form === "bulb") return "bulbs";
  if (deviceType === DeviceType.SMART_SPEAKER && form === "speaker") return "speakers";
  if (deviceType === DeviceType.SMART_SWITCH && form === "plug") return "smart plugs";
  if (deviceType === DeviceType.SMART_SWITCH && form === "in_wall") return "in-wall switches";
  return null;
};

const standbySummary = (profiles: PowerProfile[]) => {
  const groups = new Map<string, number[]>();
  for (const profile of profiles) {
    const { standbyPower, mainsVoltage } = profile;
    const type = standbyGroup(profile);
    if (
      !type ||
      mainsVoltage == null ||
      !Number.isFinite(mainsVoltage) ||
      mainsVoltage < 100 ||
      standbyPower == null ||
      !Number.isFinite(standbyPower) ||
      standbyPower < 0 ||
      !originalMeasurement(profile)
    ) {
      continue;
    }

    const key = `${type} measured at ${mainsVoltage} V`;
    const group = groups.get(key) ?? [];
    group.push(standbyPower);
    groups.set(key, group);
  }

  // Name the sample explicitly and avoid summarising fewer than three readings.
  const largest = [...groups].sort(
    (a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0], "en"),
  )[0];
  if (!largest || largest[1].length < 3) return null;
  const [label, readings] = largest;
  const value = median(readings);
  if (value == null) return null;
  const watts = numberFormat.format(value);
  return `Median standby power was ${watts} W across ${readings.length} ${label}.`;
};

// Prefer comparisons featuring this brand over broad categories, and keep the hero compact.
const relatedLinks = (profiles: PowerProfile[]) => {
  const groups: ComparisonGroup[] = [
    "philips-hue",
    "hue-gu10",
    "ikea-tradfri",
    "ikea-vs-hue",
    "sonos-speakers",
    "shelly",
    "echo-vs-nest",
    "soundbars",
    "robot-vacuums",
    "smart-plugs",
    "network-devices",
    "zigbee-vs-wifi",
    "smart-bulbs",
    "smart-led-strips",
    "e27-filament-bulbs",
    "e14-candle-bulbs",
    "zigbee-bulbs",
    "wifi-vs-zigbee-bulbs",
  ];
  const links: { to: string; label: string }[] = [];
  for (const group of groups) {
    if (group === "smart-bulbs" && links.some((link) => link.to === "/compare/ikea-vs-hue"))
      continue;
    if (!profiles.some((profile) => belongsToComparison(profile, group))) continue;
    links.push({ to: `/compare/${group}`, label: comparisons[group].title });
    if (group === "smart-plugs") {
      links.push({ to: studies.plugs.path, label: "Smart plug standby study" });
    }
    if (links.length >= 3) break;
  }
  return links.slice(0, 3);
};

// Compute once with the complete records, before the loader discards measurement provenance.
export const manufacturerHighlights = (profiles: PowerProfile[]) => ({
  labProfiles: profiles.filter((profile) =>
    profile.measurementSources?.some((source) => source.type === "manufacturer_lab"),
  ).length,
  standby: standbySummary(profiles),
  links: relatedLinks(profiles),
});

export type ManufacturerHighlights = ReturnType<typeof manufacturerHighlights>;
