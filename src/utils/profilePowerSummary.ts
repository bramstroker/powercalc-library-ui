import type { PowerProfile } from "../types/PowerProfile";

import { isPlug } from "./energy";

/** Keep estimates and self-consumption explicit when these sentences are quoted on their own. */
export const profilePowerSummary = (profile: PowerProfile): string => {
  const device = `${profile.manufacturer.fullName} ${profile.modelId}`;
  if (profile.typicalPower != null) {
    return [
      `${device} has an estimated 24-hour average power of ${profile.typicalPower} W.`,
      profile.typicalPowerDescription ??
        (profile.onlySelfUsage || isPlug(profile) ? "Connected appliances are excluded." : null),
    ]
      .filter(Boolean)
      .join(" ");
  }
  const values: string[] = [];
  if (profile.standbyPower != null) {
    values.push(
      `${profile.standbyPower} W in standby${profile.standbyPowerEstimated ? " (estimated, not measured)" : ""}`,
    );
  }
  if (profile.standbyPowerOn != null) {
    values.push(`${profile.standbyPowerOn} W standby with the switch on`);
  }
  if (!isPlug(profile) && profile.maxPower != null && profile.maxPower !== profile.standbyPowerOn) {
    values.push(`a maximum of ${profile.maxPower} W`);
  }

  if (!values.length && profile.description?.trim()) {
    return `${device} power consumption. ${profile.description.trim()}`;
  }

  const sentences = [
    values.length
      ? `${device} uses ${values.length > 2 ? `${values.slice(0, -1).join(", ")} and ${values.at(-1)}` : values.join(" and ")}.`
      : `Power consumption data for ${device} is available in this Powercalc profile.`,
  ];
  if (isPlug(profile) && profile.deviceSpecs?.maxLoadWatts != null) {
    sentences.push(`Maximum connected load is ${profile.deviceSpecs.maxLoadWatts} W.`);
  }
  if (profile.onlySelfUsage || isPlug(profile)) {
    sentences.push(
      "These values cover only the device's own consumption, excluding connected appliances.",
    );
  }
  if (profile.measureDevice?.trim()) {
    sentences.push(
      `Measurement equipment: ${profile.measureDevice.trim()}${profile.mainsVoltage != null ? `; nominal mains voltage: ${profile.mainsVoltage} V` : ""}.`,
    );
  } else if (profile.mainsVoltage != null) {
    sentences.push(`Nominal mains voltage: ${profile.mainsVoltage} V.`);
  }
  return sentences.join(" ");
};
