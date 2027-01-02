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
  const specs = profile.deviceSpecs;
  return {
    mainsVoltage: profile.mainsVoltage,
    deviceSpecs: specs
      ? {
          socket: specs.socket,
          lumens: specs.lumens,
          maxLoadWatts: specs.maxLoadWatts,
          formFactor: specs.formFactor,
          connectivity: specs.connectivity,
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
