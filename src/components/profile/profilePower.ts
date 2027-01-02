import type { LibraryModel } from "../../api/library.api";
import { type DownloadLink, subProfileLinks } from "../../api/profileDetails.api";
import { CalculationStrategy } from "../../types/CalculationStrategy";
import { DeviceType } from "../../types/DeviceType";
import type { PowerProfile } from "../../types/PowerProfile";
import { hasSwitchStates } from "../../utils/energy";
import { mapSources, mapDeviceSpecs, typicalPowerFields } from "../../utils/profileMappers";

import type { ModePair } from "./calculatorModel";
import { constantWatts, power, record } from "./powerStates";

type Config = Record<string, unknown>;
export type Variant = { name: string; url?: string };
export type ProfilePower = {
  base: Config;
  graphFiles?: DownloadLink[];
  variants: Variant[];
  initial?: { name: string; config: Config };
  alternate?: { name: string; config: Config };
};

// Only combine known complementary modes. Two sizes or hardware revisions
// must never become a daily schedule just because there are two files.
export const cameraVariants = (profile: PowerProfile, variants: Variant[]) => {
  if (
    profile.deviceType !== DeviceType.CAMERA ||
    profile.calculationStrategy !== CalculationStrategy.FIXED ||
    profile.typicalPower != null ||
    profile.standbyPower != null ||
    variants.length !== 2
  )
    return;
  const day = variants.find((v) => ["default", "day"].includes(v.name));
  const night = variants.find((v) => ["infrared", "night", "night_vision"].includes(v.name));
  return day?.url && night?.url ? { day, night } : undefined;
};

export const cameraReadings = (day?: Config, night?: Config): ModePair | undefined => {
  const watts = (cfg?: Config) =>
    cfg &&
    cfg.standby_power == null &&
    cfg.typical_power == null &&
    (cfg.calculation_strategy == null || cfg.calculation_strategy === CalculationStrategy.FIXED)
      ? constantWatts(cfg.fixed_config)
      : undefined;
  const dayPower = watts(day),
    nightPower = watts(night);
  if (dayPower == null || nightPower == null) return;
  return [
    { label: "Night mode", watts: nightPower },
    { label: "Day mode", watts: dayPower },
  ];
};

export const effectiveProfile = (
  profile: PowerProfile,
  base?: Config,
  variant?: Config,
): PowerProfile => {
  const config = { ...base, ...variant };
  const typical = variant?.typical_power != null ? variant : base;
  const strategy =
    Object.values(CalculationStrategy).find((s) => s === variant?.calculation_strategy) ??
    profile.calculationStrategy;
  // A measured dimmer assembly has a complete LUT. Its zero switch offset
  // is not the consumption of the lights while on.
  const assembly =
    strategy === CalculationStrategy.LUT && profile.deviceType === DeviceType.SMART_DIMMER;
  return {
    ...profile,
    standbyPowerEstimated:
      typeof variant?.standby_power_estimated === "boolean"
        ? variant.standby_power_estimated
        : profile.standbyPowerEstimated,
    measureMethod:
      typeof variant?.measure_method === "string" ? variant.measure_method : profile.measureMethod,
    measureDevice:
      typeof variant?.measure_device === "string" ? variant.measure_device : profile.measureDevice,
    measureDescription:
      typeof variant?.measure_description === "string"
        ? variant.measure_description
        : profile.measureDescription,
    measurementSources: Array.isArray(variant?.measurement_sources)
      ? mapSources(variant.measurement_sources as LibraryModel["measurement_sources"])
      : profile.measurementSources,
    deviceSpecs: variant?.device_specs
      ? mapDeviceSpecs(variant.device_specs as LibraryModel["device_specs"])
      : profile.deviceSpecs,
    calculationStrategy: strategy,
    ...typicalPowerFields(typical?.typical_power, typical?.typical_power_description),
    standbyPower: power(config.standby_power) ?? power(profile.standbyPower) ?? null,
    standbyPowerOn: assembly
      ? undefined
      : (power(config.standby_power_on) ?? power(profile.standbyPowerOn)),
  };
};

export const needsProfileConfig = (profile: PowerProfile) =>
  profile.subProfileCount > 0 ||
  (!hasSwitchStates(profile) && profile.calculationStrategy !== CalculationStrategy.LUT);

export const profileVariants = (files: DownloadLink[]): Variant[] => {
  const models = subProfileLinks(files);
  const variants = new Map<string, Variant>();
  for (const { path, url } of models) {
    const [name, file] = path.split("/");
    if (name && file === "model.json") variants.set(name, { name, url });
  }
  // Some lightstrip lengths only provide lookup tables and share the base model.
  for (const { path } of files) {
    const [name, file] = path.split("/");
    if (
      name &&
      /^(brightness|color_temp|hs|effect)\.csv(\.gz)?$/u.test(file) &&
      !variants.has(name)
    )
      variants.set(name, { name });
  }
  return [...variants.values()];
};

export const selectVariant = (variants: Variant[], base?: Config, requested?: string | null) => {
  const preferred = record(base?.sub_profile_select).default;
  return (
    variants.find(({ name }) => name === requested) ??
    variants.find(({ name }) => name === preferred) ??
    // A strip without an explicit default uses its standard length before extensions.
    variants.find(({ name, url }) => !url && name === "standard_length") ??
    variants[0]
  );
};
