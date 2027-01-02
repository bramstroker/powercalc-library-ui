import type { PowerProfile, ProfileSummary } from "../types/PowerProfile";

/** Do not serialize measurement descriptions/settings into every collection's loader payload. */
export const profileSummary = (profile: PowerProfile): ProfileSummary => ({
  manufacturer: profile.manufacturer,
  modelId: profile.modelId,
  name: profile.name,
  aliases: profile.aliases,
  deviceType: profile.deviceType,
  createdAt: profile.createdAt,
  calculationStrategy: profile.calculationStrategy,
  standbyPower: profile.standbyPower,
  ...(profile.standbyPowerEstimated && { standbyPowerEstimated: true }),
  maxPower: profile.maxPower,
  usageStats: profile.usageStats,
});

// Keep collection pages searchable without sending full measurement records to the browser.
export const profileSearchFields = (profile: PowerProfile) => {
  // The router serializes even undefined keys for each device in a comparison.
  const specs = profile.deviceSpecs;
  return {
    mainsVoltage: profile.mainsVoltage,
    deviceSpecs: specs
      ? {
          ...(specs.socket != null && { socket: specs.socket }),
          ...(specs.lumens != null && { lumens: specs.lumens }),
          ...(specs.maxLoadWatts != null && { maxLoadWatts: specs.maxLoadWatts }),
          ...(specs.formFactor != null && { formFactor: specs.formFactor }),
          ...(specs.connectivity != null && { connectivity: specs.connectivity }),
        }
      : undefined,
    ...(profile.gtin?.length ? { gtin: profile.gtin } : {}),
    ...(profile.legacyIds?.length ? { legacyIds: profile.legacyIds } : {}),
  };
};

export const searchableProfileSummary = (profile: PowerProfile) => ({
  ...profileSummary(profile),
  ...profileSearchFields(profile),
});
