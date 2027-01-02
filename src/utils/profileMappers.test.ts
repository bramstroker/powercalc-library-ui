import { describe, expect, it } from "vitest";

import type { LibraryModel } from "../api/library.api";
import { CalculationStrategy } from "../types/CalculationStrategy";
import type { Manufacturer, UsageStats } from "../types/PowerProfile";

import { mapToBasePowerProfile, typicalPowerFields } from "./profileMappers";

const manufacturer: Manufacturer = { dirName: "signify", fullName: "Signify", aliases: [] };

const usageStats: UsageStats = {
  installationCount: 12,
  deviceCount: 34,
  percentage: 1.5,
};

const createModel = (overrides: Partial<LibraryModel> = {}): LibraryModel => ({
  id: "LCA001",
  name: "Hue White A60",
  device_type: "light",
  color_modes: ["brightness", "color_temp"],
  aliases: ["LWB010", "LWB014"],
  authors: [{ name: "Bram", email: "bram@example.com", github: "bramstroker" }],
  updated_at: "2025-01-02T03:04:05Z",
  created_at: "2024-01-02T03:04:05Z",
  description: "A light bulb",
  measure_device: "Shelly Plug S",
  measure_method: "script",
  measure_description: "Measured with the powercalc measure tool",
  calculation_strategy: CalculationStrategy.LUT,
  max_power: 9,
  standby_power: 0.4,
  standby_power_on: 0.5,
  sub_profile_count: 2,
  min_version: "1.16.0",
  compatible_integrations: ["hue"],
  ...overrides,
});

describe("mapToBasePowerProfile", () => {
  it("keeps the typical draw separate from the measured standby and peak", () => {
    const model = createModel({
      typical_power: 2.345,
      typical_power_description: "  Twelve hours in each mode. ",
    });
    expect(mapToBasePowerProfile(model, manufacturer, usageStats)).toMatchObject({
      typicalPower: 2.345,
      typicalPowerDescription: "Twelve hours in each mode.",
      standbyPower: 0.4,
      maxPower: 9,
    });
  });

  it("allows zero and drops invalid averages together with their assumptions", () => {
    expect(typicalPowerFields(0, " ")).toEqual({
      typicalPower: 0,
      typicalPowerDescription: undefined,
    });
    for (const watts of [undefined, null, -1, NaN, Infinity, "3.2"]) {
      expect(typicalPowerFields(watts, "Ignored")).toEqual({});
    }
    const parent = typicalPowerFields(2, "Two hours active.");
    expect({ ...parent, ...typicalPowerFields(1, undefined) }).toEqual({
      typicalPower: 1,
      typicalPowerDescription: undefined,
    });
  });

  it("maps the library model onto a power profile", () => {
    const profile = mapToBasePowerProfile(createModel(), manufacturer, usageStats);

    expect(profile).toMatchObject({
      manufacturer,
      modelId: "LCA001",
      name: "Hue White A60",
      deviceType: "light",
      colorModes: ["brightness", "color_temp"],
      description: "A light bulb",
      measureDevice: "Shelly Plug S",
      measureMethod: "script",
      calculationStrategy: "lut",
      maxPower: 9,
      standbyPower: 0.4,
      standbyPowerOn: 0.5,
      subProfileCount: 2,
      minVersion: "1.16.0",
      compatibleIntegrations: ["hue"],
      usageStats,
    });
  });

  it("keeps the aliases as a list", () => {
    const profile = mapToBasePowerProfile(createModel(), manufacturer, usageStats);

    expect(profile.aliases).toEqual(["LWB010", "LWB014"]);
  });

  it("maps the model GTINs", () => {
    const profile = mapToBasePowerProfile(
      createModel({ gtin: ["8719514291218", "8719514291225"] }),
      manufacturer,
      usageStats,
    );

    expect(profile.gtin).toEqual(["8719514291218", "8719514291225"]);
  });

  it("keeps legacy directory IDs separate from product aliases", () => {
    const profile = mapToBasePowerProfile(
      createModel({ legacy_ids: ["Hue LCA 001"] }),
      manufacturer,
      usageStats,
    );

    expect(profile.legacyIds).toEqual(["Hue LCA 001"]);
  });

  it("parses the timestamps into dates", () => {
    const profile = mapToBasePowerProfile(createModel(), manufacturer, usageStats);

    expect(profile.createdAt.toISOString()).toBe("2024-01-02T03:04:05.000Z");
    expect(profile.updatedAt?.toISOString()).toBe("2025-01-02T03:04:05.000Z");
  });

  it("maps every author", () => {
    const profile = mapToBasePowerProfile(
      createModel({
        authors: [
          { name: "Bram", email: "bram@example.com", github: "bramstroker" },
          { name: "Contributor Two", github: "contributor-two" },
        ],
      }),
      manufacturer,
      usageStats,
    );

    expect(profile.authors).toEqual([
      { name: "Bram", email: "bram@example.com", githubUsername: "bramstroker" },
      { name: "Contributor Two", githubUsername: "contributor-two" },
    ]);
  });

  it("falls back to empty defaults when optional fields are missing", () => {
    const model = createModel({
      aliases: undefined,
      legacy_ids: undefined,
      color_modes: undefined,
      max_power: undefined,
      standby_power: undefined,
      min_version: undefined,
      sub_profile_count: 0,
      compatible_integrations: undefined,
      authors: undefined,
    });

    const profile = mapToBasePowerProfile(model, manufacturer, usageStats);

    expect(profile.aliases).toEqual([]);
    expect(profile.legacyIds).toEqual([]);
    expect(profile.colorModes).toEqual([]);
    expect(profile.maxPower).toBeNull();
    expect(profile.standbyPower).toBeNull();
    expect(profile.minVersion).toBeNull();
    expect(profile.subProfileCount).toBe(0);
    expect(profile.compatibleIntegrations).toEqual([]);
    expect(profile.authors).toEqual([]);
  });

  it("treats a max power of zero as unknown", () => {
    const profile = mapToBasePowerProfile(createModel({ max_power: 0 }), manufacturer, usageStats);

    expect(profile.maxPower).toBeNull();
  });

  it("maps the LUT quality scores", () => {
    const model = createModel({ lut_quality: { score: 84.2, brightness: 97.9, color_temp: 84.2 } });

    const profile = mapToBasePowerProfile(model, manufacturer, usageStats);

    expect(profile.lutQuality).toEqual({ score: 84.2, brightness: 97.9, colorTemp: 84.2 });
  });

  it("leaves the LUT quality null for a profile without LUT files", () => {
    const profile = mapToBasePowerProfile(createModel(), manufacturer, usageStats);

    expect(profile.lutQuality).toBeNull();
  });

  it("maps the voltage range", () => {
    const model = createModel({ voltage_range: { min: 224.2, max: 229.3 } });

    const profile = mapToBasePowerProfile(model, manufacturer, usageStats);

    expect(profile.voltageRange).toEqual({ min: 224.2, max: 229.3 });
  });

  it("leaves the voltage range null when the measurement did not record it", () => {
    const profile = mapToBasePowerProfile(createModel(), manufacturer, usageStats);

    expect(profile.voltageRange).toBeNull();
  });

  it("maps the power range", () => {
    const model = createModel({ power_range: { min: 0.72, max: 8.5 } });

    const profile = mapToBasePowerProfile(model, manufacturer, usageStats);

    expect(profile.powerRange).toEqual({ min: 0.72, max: 8.5 });
  });

  it("maps the device specs a light carries", () => {
    const model = createModel({
      device_specs: {
        socket: "E27",
        form_factor: "bulb",
        lumens: 806,
        rated_power: 9.5,
        connectivity: ["zigbee", "matter"],
      },
    });

    const profile = mapToBasePowerProfile(model, manufacturer, usageStats);

    expect(profile.deviceSpecs).toEqual({
      socket: ["E27"],
      formFactor: "bulb",
      lumens: 806,
      ratedPower: 9.5,
      connectivity: ["zigbee", "matter"],
    });
  });

  it("maps every socket when a profile fits multiple regional equivalents", () => {
    const model = createModel({
      device_specs: { socket: ["E26", "E27"], form_factor: "bulb" },
    });

    const profile = mapToBasePowerProfile(model, manufacturer, usageStats);

    expect(profile.deviceSpecs?.socket).toEqual(["E26", "E27"]);
  });

  it("maps the device specs a smart switch carries", () => {
    const model = createModel({
      device_specs: {
        form_factor: "inline",
        rated_power: 1.2,
        connectivity: ["zwave"],
        max_load_watts: 2500,
        power_monitoring: true,
      },
    });

    const profile = mapToBasePowerProfile(model, manufacturer, usageStats);

    expect(profile.deviceSpecs).toEqual({
      socket: undefined,
      formFactor: "inline",
      lumens: undefined,
      ratedPower: 1.2,
      connectivity: ["zwave"],
      maxLoadWatts: 2500,
      powerMonitoring: true,
    });
  });

  it("preserves a false power-monitoring claim", () => {
    const model = createModel({ device_specs: { power_monitoring: false } });

    const profile = mapToBasePowerProfile(model, manufacturer, usageStats);

    expect(profile.deviceSpecs?.powerMonitoring).toBe(false);
  });

  it("takes the stated mains voltage over the measured range", () => {
    const model = createModel({ mains_voltage: 120, voltage_range: { min: 224.2, max: 229.3 } });

    const profile = mapToBasePowerProfile(model, manufacturer, usageStats);

    expect(profile.mainsVoltage).toBe(120);
  });

  it("reads the nominal mains voltage off the measured range", () => {
    const model = createModel({ voltage_range: { min: 224.2, max: 229.3 } });

    const profile = mapToBasePowerProfile(model, manufacturer, usageStats);

    expect(profile.mainsVoltage).toBe(230);
  });

  it("recognises a profile measured on a 120 V supply", () => {
    const model = createModel({ voltage_range: { min: 118.1, max: 121.4 } });

    const profile = mapToBasePowerProfile(model, manufacturer, usageStats);

    expect(profile.mainsVoltage).toBe(120);
  });

  it("leaves the mains voltage null when nothing recorded it", () => {
    const profile = mapToBasePowerProfile(createModel(), manufacturer, usageStats);

    expect(profile.mainsVoltage).toBeNull();
  });

  it("preserves UTC for legacy timestamps and respects explicit offsets", () => {
    const profile = mapToBasePowerProfile(
      createModel({
        updated_at: "2026-12-26T09:50:43",
        measurement_updated_at: "2026-12-26T10:50:43+01:00",
      }),
      manufacturer,
      usageStats,
    );
    expect(profile.updatedAt?.toISOString()).toBe("2026-12-26T09:50:43.000Z");
    expect(profile.measurementUpdatedAt?.toISOString()).toBe("2026-12-26T09:50:43.000Z");
  });

  it("maps the measurement date separately from the profile update date", () => {
    const model = createModel({ measurement_updated_at: "2024-05-03T09:11:32Z" });

    const profile = mapToBasePowerProfile(model, manufacturer, usageStats);

    expect(profile.measurementUpdatedAt?.toISOString()).toBe("2024-05-03T09:11:32.000Z");
  });

  it("defaults the metadata a profile does not carry", () => {
    const profile = mapToBasePowerProfile(createModel(), manufacturer, usageStats);

    expect(profile.powerRange).toBeNull();
    expect(profile.deviceSpecs).toBeNull();
    expect(profile.measurementUpdatedAt).toBeNull();
    expect(profile.standbyPowerEstimated).toBe(false);
    expect(profile.gtin).toEqual([]);
    expect(profile.productUrl).toBeNull();
  });

  it("rejects an unsafe product URL", () => {
    const profile = mapToBasePowerProfile(
      createModel({ product_url: "data:text/html,<script>alert(1)</script>" }),
      manufacturer,
      usageStats,
    );

    expect(profile.productUrl).toBeNull();
  });
});

it("keeps supplied measurements separate from contributors and rejects unsafe source links", () => {
  const model = createModel({
    measure_device: undefined,
    measure_method: undefined,
    measurement_sources: [
      { type: "manufacturer_lab", name: "Example", url: "javascript:alert(1)" },
    ],
    device_specs: {
      power_monitoring: true,
      metering_scope: { power: "load_only", url: "https://example.org/manual" },
    },
  });
  const profile = mapToBasePowerProfile(model, manufacturer, usageStats);
  expect(profile.measurementSources?.[0]).toMatchObject({ name: "Example", url: undefined });
  expect(profile.authors).toHaveLength(1);
  expect(profile.deviceSpecs?.meteringScope).toEqual(model.device_specs?.metering_scope);
});
