import type { comparisons } from "../config/comparisons.mjs";
import { DeviceType } from "../types/DeviceType";
import type { PowerProfile } from "../types/PowerProfile";

import { profileProductName } from "./profilePresentation";
import { profilePath } from "./urlSlugs.mjs";

export const isPlug = (profile: PowerProfile) =>
  profile.deviceType === DeviceType.SMART_SWITCH && profile.deviceSpecs?.formFactor === "plug";

export const hasSwitchStates = (profile: PowerProfile) =>
  (profile.deviceType === DeviceType.SMART_SWITCH ||
    profile.deviceType === DeviceType.SMART_DIMMER) &&
  profile.standbyPowerOn != null;

export const annualKwh = (watts: number, hoursPerDay = 24) => (watts * hoursPerDay * 365) / 1000;

export const parseRate = (input: string) => {
  const value = input.trim().replace(",", ".");
  if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(value)) return null;
  const rate = Number(value);
  return Number.isFinite(rate) ? rate : null;
};

export type ComparisonGroup = keyof typeof comparisons;

const isHue = (profile: PowerProfile) =>
  profile.manufacturer.dirName === "signify" && /^(?:Philips )?Hue\b/i.test(profile.name);

export const comparisonGroup = (profile: PowerProfile): ComparisonGroup | null => {
  // Standby can describe the empty dock, so only use the dedicated measurement.
  if (profile.deviceType === DeviceType.VACUUM_ROBOT) {
    const watts = profile.dockedIdlePower;
    return !profile.linkedProfile && watts != null && Number.isFinite(watts) && watts > 0
      ? "robot-vacuums"
      : null;
  }
  if (profile.standbyPower == null) return null;
  // USB adaptors can also have the plug form factor. Only compare documented mains supplies.
  if (
    isPlug(profile) &&
    profile.standbyPowerOn != null &&
    profile.mainsVoltage != null &&
    profile.mainsVoltage >= 100
  )
    return "smart-plugs";
  if (!profile.standbyPowerEstimated && !profile.linkedProfile) {
    if (profile.deviceType === DeviceType.LIGHT) {
      if (isHue(profile)) return "philips-hue";
      if (profile.deviceSpecs?.formFactor === "bulb") return "smart-bulbs";
    }
  }
  if (profile.deviceType !== DeviceType.SMART_SPEAKER) return null;
  const brand = profile.manufacturer.dirName;
  if (
    (brand === "amazon" && /^Echo\b/i.test(profile.name)) ||
    (brand === "google" && /^Nest\b/i.test(profile.name))
  ) {
    return "echo-vs-nest";
  }
  return null;
};

export const belongsToComparison = (profile: PowerProfile, group: ComparisonGroup) => {
  const primary = comparisonGroup(profile);
  if (primary === group) return true;
  if (group === "zigbee-vs-wifi" && primary === "smart-plugs") {
    const radios = profile.deviceSpecs?.connectivity ?? [];
    return (
      profile.mainsVoltage === 230 &&
      radios.includes("zigbee") !== radios.includes("wifi") &&
      !profile.standbyPowerEstimated &&
      !profile.linkedProfile &&
      profile.manufacturer.dirName !== "tasmota" &&
      !/\bcopied from\b/i.test(profile.measureDescription ?? "")
    );
  }
  if (primary !== "smart-bulbs" && primary !== "philips-hue") return false;
  if (profile.deviceSpecs?.formFactor !== "bulb") return false;
  return (
    group === "smart-bulbs" ||
    (group === "ikea-vs-hue" && (profile.manufacturer.dirName === "ikea" || isHue(profile)))
  );
};

export const median = (values: number[]) => {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(values.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

export const deviceLink = (profile: PowerProfile) => ({
  path: profilePath(profile.manufacturer.dirName, profile.modelId),
  name: profileProductName(profile) || profile.modelId,
  brand: profile.manufacturer.fullName,
  model: profile.modelId,
  standby: profile.standbyPower,
  estimated: Boolean(profile.standbyPowerEstimated),
});

export type DeviceLink = ReturnType<typeof deviceLink>;

// Prefer the same form factor and voltage, then the same brand. Never suggest the current device.
export const relatedDevices = (profile: PowerProfile, profiles: PowerProfile[]) => {
  const matching = profiles.filter(
    (other) =>
      (other.manufacturer.dirName !== profile.manufacturer.dirName ||
        other.modelId !== profile.modelId) &&
      other.deviceType === profile.deviceType &&
      (!profile.deviceSpecs?.formFactor ||
        profile.deviceSpecs.formFactor === other.deviceSpecs?.formFactor) &&
      (!profile.mainsVoltage ||
        (!isPlug(profile) && !other.mainsVoltage) ||
        profile.mainsVoltage === other.mainsVoltage) &&
      other.standbyPower != null,
  );
  const priority = (other: PowerProfile) =>
    Number(other.mainsVoltage === profile.mainsVoltage) * 2 +
    Number(other.manufacturer.dirName === profile.manufacturer.dirName);
  return matching
    .sort((a, b) => priority(b) - priority(a) || (a.standbyPower ?? 0) - (b.standbyPower ?? 0))
    .slice(0, 3)
    .map(deviceLink);
};
