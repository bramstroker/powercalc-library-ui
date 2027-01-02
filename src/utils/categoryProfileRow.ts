import type { PowerProfile } from "../types/PowerProfile";

// Most profiles have a single socket, radio or barcode. Primitive values can be
// deduplicated by the router, whereas every array and Date needs a separate record.
const compact = <T extends string>(values?: T[]) =>
  !values?.length ? undefined : values.length === 1 ? values[0] : values;
const expand = <T extends string>(value?: T | T[]) => (typeof value === "string" ? [value] : value);

// The largest category contains hundreds of profiles. React Router writes each object key
// into the route data AND the HTML. Transport one flat row per profile and restore named
// fields once at the route boundary, keeping every profile available offline for filtering.
export const categoryProfileRow = (profile: PowerProfile) => {
  const { deviceSpecs, usageStats } = profile;
  return [
    profile.manufacturer.dirName,
    profile.manufacturer.fullName,
    profile.manufacturer.aliases,
    profile.modelId,
    profile.name,
    compact(profile.aliases),
    compact(profile.legacyIds),
    compact(profile.gtin),
    profile.deviceType,
    profile.createdAt.getTime(),
    profile.calculationStrategy,
    profile.standbyPower,
    profile.maxPower,
    profile.mainsVoltage,
    compact(deviceSpecs?.socket),
    deviceSpecs?.formFactor,
    compact(deviceSpecs?.connectivity),
    deviceSpecs?.lumens,
    deviceSpecs?.maxLoadWatts,
    usageStats.installationCount,
    usageStats.deviceCount,
    usageStats.percentage,
    usageStats.available,
    profile.standbyPowerEstimated,
  ] as const;
};

export const categoryProfileFromRow = ([
  dirName,
  fullName,
  manufacturerAliases,
  modelId,
  name,
  aliases,
  legacyIds,
  gtin,
  deviceType,
  createdAt,
  calculationStrategy,
  standbyPower,
  maxPower,
  mainsVoltage,
  socket,
  formFactor,
  connectivity,
  lumens,
  maxLoadWatts,
  installationCount,
  deviceCount,
  percentage,
  available,
  standbyPowerEstimated,
]: ReturnType<typeof categoryProfileRow>) => ({
  manufacturer: { dirName, fullName, aliases: manufacturerAliases },
  modelId,
  name,
  aliases: expand(aliases) ?? [],
  legacyIds: expand(legacyIds),
  gtin: expand(gtin) ?? [],
  deviceType,
  createdAt: new Date(createdAt),
  calculationStrategy,
  standbyPower,
  standbyPowerEstimated,
  maxPower,
  mainsVoltage,
  deviceSpecs: {
    socket: expand(socket),
    formFactor,
    connectivity: expand(connectivity),
    lumens,
    maxLoadWatts,
  },
  usageStats: { installationCount, deviceCount, percentage, available },
});
