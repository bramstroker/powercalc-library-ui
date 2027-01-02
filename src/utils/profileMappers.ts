import type { LibraryModel } from "../api/library.api";
import type { ColorMode } from "../types/ColorMode";
import type { DeviceType } from "../types/DeviceType";
import type {
  DeviceSpecs,
  LutQuality,
  Manufacturer,
  PowerProfile,
  UsageStats,
} from "../types/PowerProfile";

import { safeHttpsUrl } from "./externalUrls";

// Older catalogues omit the UTC suffix. Keep timestamps in markup and JSON-LD independent of the build machine.
const catalogueDate = (value: string) =>
  new Date(/T\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/u.test(value) ? value + "Z" : value);

const mapLutQuality = (quality: LibraryModel["lut_quality"]): LutQuality | null =>
  quality
    ? { score: quality.score, brightness: quality.brightness, colorTemp: quality.color_temp }
    : null;

export const mapSources = (sources: LibraryModel["measurement_sources"]) =>
  sources?.map(({ type, name, credit, url, measured_on, fields }) => ({
    type,
    name,
    credit,
    url: safeHttpsUrl(url) ?? undefined,
    measured_on,
    fields,
  }));

export const mapDeviceSpecs = (specs: LibraryModel["device_specs"]): DeviceSpecs | null =>
  specs
    ? {
        socket: specs.socket
          ? Array.isArray(specs.socket)
            ? specs.socket
            : [specs.socket]
          : undefined,
        formFactor: specs.form_factor,
        lumens: specs.lumens,
        ratedPower: specs.rated_power,
        connectivity: specs.connectivity ?? [],
        maxLoadWatts: specs.max_load_watts,
        powerMonitoring: specs.power_monitoring,
        meteringScope: specs.metering_scope && {
          ...specs.metering_scope,
          url: safeHttpsUrl(specs.metering_scope.url) ?? undefined,
        },
      }
    : null;

/**
 * The nominal supply the profile was measured on. Most profiles state neither, but the ones that
 * recorded a `voltage_range` carry the answer in it — a measurement centred on 232 V was taken on
 * a 230 V supply. Rounding that to the nearest standard here keeps the guesswork in presentation
 * rather than baking a derived number into the library.
 */
const NOMINAL_MAINS_VOLTAGES = [100, 110, 120, 127, 220, 230, 240];

const mapMainsVoltage = (model: LibraryModel): number | null => {
  if (model.mains_voltage) return model.mains_voltage;
  if (!model.voltage_range) return null;

  const midpoint = (model.voltage_range.min + model.voltage_range.max) / 2;
  return NOMINAL_MAINS_VOLTAGES.reduce((closest, nominal) =>
    Math.abs(nominal - midpoint) < Math.abs(closest - midpoint) ? nominal : closest,
  );
};

// Keep a variant's 24-hour average and its assumptions together.
export const typicalPowerFields = (watts: unknown, description: unknown) =>
  typeof watts === "number" && Number.isFinite(watts) && watts >= 0
    ? {
        typicalPower: watts,
        typicalPowerDescription:
          typeof description === "string" ? description.trim() || undefined : undefined,
      }
    : {};

export const mapToBasePowerProfile = (
  model: LibraryModel,
  manufacturer: Manufacturer,
  usageStats: UsageStats,
): PowerProfile => {
  return {
    manufacturer,
    modelId: model.id,
    name: model.name,
    aliases: model.aliases ?? [],
    legacyIds: model.legacy_ids ?? [],
    deviceType: model.device_type as DeviceType,
    colorModes: (model.color_modes || []) as ColorMode[],
    updatedAt: catalogueDate(model.updated_at),
    createdAt: catalogueDate(model.created_at),
    description: model.description,
    measurementSources: mapSources(model.measurement_sources),
    measureDevice: model.measure_device,
    measureMethod: model.measure_method,
    measureDescription: model.measure_description,
    inputLabels: model.fields && [
      ...new Set(
        Object.values(model.fields).flatMap(({ label }) => (label?.trim() ? [label.trim()] : [])),
      ),
    ],
    calculationStrategy: model.calculation_strategy,
    ...typicalPowerFields(model.typical_power, model.typical_power_description),
    maxPower: model.max_power !== undefined && model.max_power > 0 ? model.max_power : null,
    standbyPower: model.standby_power ?? null,
    standbyPowerOn: model.standby_power_on,
    authors: (model.authors ?? []).map((author) => ({
      name: author.name,
      email: author.email,
      githubUsername: author.github,
    })),
    subProfileCount: model.sub_profile_count || 0,
    minVersion: model.min_version || null,
    compatibleIntegrations: model.compatible_integrations || [],
    measureSettings: model.measure_settings ?? null,
    measureDeviceFirmware: model.measure_device_firmware ?? null,
    discoveryBy: model.discovery_by ?? null,
    onlySelfUsage: model.only_self_usage ?? false,
    linkedProfile: model.linked_profile ?? null,
    lutQuality: mapLutQuality(model.lut_quality),
    voltageRange: model.voltage_range ?? null,
    mainsVoltage: mapMainsVoltage(model),
    powerRange: model.power_range ?? null,
    measurementUpdatedAt: model.measurement_updated_at
      ? catalogueDate(model.measurement_updated_at)
      : null,
    standbyPowerEstimated: model.standby_power_estimated ?? false,
    deviceSpecs: mapDeviceSpecs(model.device_specs),
    productUrl: safeHttpsUrl(model.product_url),
    gtin: model.gtin ?? [],
    usageStats: usageStats,
  };
};
