import type { comparisons } from "../config/comparisons.mjs";
import { CalculationStrategy } from "../types/CalculationStrategy";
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

const isTradfriBulb = (profile: PowerProfile) =>
  profile.manufacturer.dirName === "ikea" &&
  (profile.deviceSpecs?.formFactor === "bulb" || profile.deviceSpecs?.formFactor === "candle") &&
  /^TR[AÅ]DFRI\b/i.test(profile.name);

export const originalMeasurement = (profile: PowerProfile) =>
  !profile.standbyPowerEstimated &&
  !profile.measurementSources?.some(
    (source) =>
      source.type === "manufacturer_specification" &&
      (!source.fields || source.fields.includes("standby_power")),
  ) &&
  !profile.linkedProfile &&
  !/\bcopied from\b/i.test(profile.measureDescription ?? "");

// A single-value fixed network profile describes the powered device, not standby or a peak.
export const comparisonWatts = (profile: PowerProfile, group: ComparisonGroup) =>
  group === "network-devices" ? profile.powerRange?.min : profile.standbyPower;

export const comparisonGroup = (profile: PowerProfile): ComparisonGroup | null => {
  const { deviceType, deviceSpecs, mainsVoltage, manufacturer, powerRange } = profile;
  const form = deviceSpecs?.formFactor;
  if (deviceType === DeviceType.NETWORK) {
    return originalMeasurement(profile) &&
      profile.calculationStrategy === CalculationStrategy.FIXED &&
      mainsVoltage === 230 &&
      powerRange &&
      powerRange.min === powerRange.max &&
      Number.isFinite(powerRange.min) &&
      powerRange.min > 0 &&
      form &&
      ["router", "repeater", "bridge", "gateway", "switch", "access_point"].includes(form)
      ? "network-devices"
      : null;
  }
  if (
    profile.standbyPower == null ||
    !Number.isFinite(profile.standbyPower) ||
    profile.standbyPower < 0
  )
    return null;
  // USB adaptors can also have the plug form factor. Only compare documented mains supplies.
  if (
    isPlug(profile) &&
    profile.standbyPowerOn != null &&
    profile.mainsVoltage != null &&
    profile.mainsVoltage >= 100
  )
    return "smart-plugs";
  if (originalMeasurement(profile)) {
    if (
      deviceType === DeviceType.SMART_SPEAKER &&
      form === "soundbar" &&
      mainsVoltage != null &&
      mainsVoltage >= 100
    )
      return "soundbars";
    if (
      deviceType === DeviceType.SMART_SPEAKER &&
      manufacturer.dirName === "sonos" &&
      form === "speaker"
    )
      return "sonos-speakers";
    if (
      deviceType === DeviceType.SMART_SWITCH &&
      manufacturer.dirName === "shelly" &&
      form === "in_wall" &&
      mainsVoltage === 230
    )
      return "shelly";
    if (deviceType === DeviceType.LIGHT) {
      // Some multi-spot fixtures have GU10 sockets. Require the product itself to identify as GU10.
      if (isHue(profile) && deviceSpecs?.socket?.includes("GU10") && /\bGU10\b/i.test(profile.name))
        return "hue-gu10";
      if (mainsVoltage === 230) {
        if (form === "strip") return "smart-led-strips";
        if (form === "filament" && deviceSpecs?.socket?.includes("E27"))
          return "e27-filament-bulbs";
        if (form === "candle" && deviceSpecs?.socket?.includes("E14")) return "e14-candle-bulbs";
      }
      if (isTradfriBulb(profile)) return "ikea-tradfri";
    }
    if (deviceType === DeviceType.VACUUM_ROBOT && profile.standbyPower > 0) return "robot-vacuums";
  }
  if (deviceType === DeviceType.LIGHT && !profile.standbyPowerEstimated && !profile.linkedProfile) {
    if (isHue(profile)) return "philips-hue";
    if (form === "bulb") return "smart-bulbs";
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
  const radios = profile.deviceSpecs?.connectivity ?? [];
  const radioSample =
    profile.mainsVoltage === 230 && radios.includes("zigbee") !== radios.includes("wifi");
  if (group === "zigbee-vs-wifi" && primary === "smart-plugs") {
    return (
      radioSample && originalMeasurement(profile) && profile.manufacturer.dirName !== "tasmota"
    );
  }
  // A dedicated form-factor page can be the closest link on the profile while
  // the same measurement still belongs to the wider brand comparison.
  if (profile.deviceType !== DeviceType.LIGHT || !primary) return false;
  if (group === "philips-hue") return isHue(profile);
  if (group === "ikea-tradfri") return isTradfriBulb(profile) && originalMeasurement(profile);
  if (profile.deviceSpecs?.formFactor !== "bulb") return false;
  if (group === "zigbee-bulbs") return radios.includes("zigbee") && originalMeasurement(profile);
  if (group === "wifi-vs-zigbee-bulbs") return radioSample && originalMeasurement(profile);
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
