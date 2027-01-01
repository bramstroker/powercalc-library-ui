import { describe, expect, it } from "vitest";

import { CalculationStrategy } from "../../types/CalculationStrategy";
import { DeviceType } from "../../types/DeviceType";
import type { PowerProfile } from "../../types/PowerProfile";

import { resolveCalculator } from "./calculatorModel";
import { cameraReadings, cameraVariants, effectiveProfile } from "./profilePower";
import { profileScenario, scenarioEnergy } from "./profileScenario";

const profile = (
  deviceType: DeviceType,
  calculationStrategy: CalculationStrategy,
  standbyPower: number | null = null,
) => ({ deviceType, calculationStrategy, standbyPower }) as PowerProfile;

const run = (p: PowerProfile, config: Record<string, unknown>, query = "") =>
  profileScenario(resolveCalculator(p, config), new URLSearchParams(query));

describe("calculator selection", () => {
  const relay = profile(DeviceType.SMART_SWITCH, CalculationStrategy.MULTI_SWITCH, 0.6);
  const config = { multi_switch_config: { power: 0.3, entities: ["a", "b"] } };
  it("counts standby once and adds only the active relay hours", () => {
    const sc = run(relay, config, "relays=2&hours=8&count=4");
    expect(sc.model.kind).toBe("multiSwitch");
    expect(scenarioEnergy(sc).active).toBe(1.2);
    expect(scenarioEnergy(sc).energy?.total).toBeCloseTo((0.6 * 24 + 2 * 0.3 * 8) * 0.365);
    expect(scenarioEnergy(run(relay, config, "hours=0")).energy?.total).toBeCloseTo(0.6 * 8.76);
    for (const input of ["0", "-1", "1.5", "3", "NaN"])
      expect(run(relay, config, "relays=" + input).relays).toBe(1);
  });
  it("keeps a published average and never treats off loads as increments", () => {
    expect(run({ ...relay, typicalPower: 2 }, config).model.kind).toBe("typical");
    for (const value of [{ power: 0.3, power_off: 0.2 }, { power: "{{ relay }}" }, { power: -1 }]) {
      expect(run(relay, { multi_switch_config: value }).model.kind).toBe("standby");
    }
  });
  it("supports only complementary, constant camera variants", () => {
    const p = profile(DeviceType.CAMERA, CalculationStrategy.FIXED);
    const day = { name: "default", url: "day" },
      night = { name: "night_vision", url: "night" };
    expect(cameraVariants(p, [night, day])).toEqual({ day, night });
    expect(cameraVariants(p, [day, { ...night, name: "other" }])).toBeUndefined();
    expect(cameraVariants(p, [day, night, { name: "third" }])).toBeUndefined();
    const fixed = { fixed_config: { power: 2 } };
    expect(cameraReadings(fixed, { fixed_config: { power: "{{ watts }}" } })).toBeUndefined();
    expect(cameraReadings(fixed, { ...fixed, standby_power: 0 })).toBeUndefined();
    const pair = cameraReadings(fixed, { fixed_config: { power: 4 } });
    const calc = resolveCalculator(p, fixed, pair);
    expect(calc.model.kind).toBe("dual");
    expect(
      scenarioEnergy(profileScenario(calc, new URLSearchParams("hours=8"))).energy?.total,
    ).toBeCloseTo(23.36);
  });
  it("distinguishes a dimmer's own power from the measured assembly", () => {
    const p = {
      ...profile(DeviceType.SMART_DIMMER, CalculationStrategy.LINEAR, 0.1),
      standbyPowerOn: 0.1,
      subProfileCount: 2,
    };
    const variant = { calculation_strategy: "lut", standby_power_on: 0 };
    const sc = run(effectiveProfile(p, {}, variant), variant, "count=5");
    expect(sc.model).toMatchObject({ kind: "light", assembly: true });
    expect(sc.count).toBe(1);
    expect(scenarioEnergy(sc, 5).energy?.total).toBeCloseTo(8.03);
    expect(run(p, {}).model.kind).toBe("toggle");
  });
  it("uses the selected light variant's calibrated brightness scale", () => {
    const base = profile(DeviceType.LIGHT, CalculationStrategy.LUT, 0.5);
    const variant = {
      calculation_strategy: "linear",
      standby_power: 0,
      linear_config: { calibrate: ["1 -> 1.2", "128 -> 1.5", "255 -> 1.7"] },
    };
    const sc = run(effectiveProfile(base, {}, variant), variant, "level=50");
    expect(sc.axis).toBe("Brightness");
    expect(sc.levels).toEqual([1, 50, 100]);
    expect(scenarioEnergy(sc).energy?.total).toBeCloseTo(2.19);
  });
  it("keeps calibrated speed and adds only selected fixed features", () => {
    const fan = profile(DeviceType.FAN, CalculationStrategy.COMPOSITE, 1);
    const cfg = {
      composite_config: {
        mode: "sum_all",
        strategies: [
          { linear: { calibrate: ["50 -> 5", "100 -> 10"] } },
          {
            condition: { condition: "state", attribute: "oscillating", state: true },
            fixed: { power: 2.39 },
          },
          {
            condition: {
              condition: "state",
              entity_id: "[[entity_by_translation_key:light]]",
              state: "on",
            },
            fixed: { power: "{{ light }}" },
          },
        ],
      },
    };
    const sc = run(fan, cfg, "features=oscillating,oscillating,light&hours=4");
    expect(sc.features).toHaveLength(1);
    expect(scenarioEnergy(sc).active).toBe(7.39);
    expect(scenarioEnergy(sc).energy?.total).toBeCloseTo((20 + 4 * 7.39) * 0.365);
    expect(scenarioEnergy(run(fan, cfg)).active).toBe(5);
  });
  it("keeps first-match effects separate from additive display loads", () => {
    const p = profile(DeviceType.LIGHT, CalculationStrategy.COMPOSITE, 1);
    const lut = { lut: {} };
    const effect = {
      condition: { condition: "state", attribute: "effect", state: "Night light" },
      fixed: { power: 1.24 },
    };
    const effects = { composite_config: [effect, lut] };
    expect(scenarioEnergy(run(p, effects), 5).active).toBe(5);
    expect(scenarioEnergy(run(p, effects, "mode=Night+light"), 5).active).toBe(1.24);
    const relay = { multi_switch: { power: 0.3, power_off: 0, entities: ["a", "b"] } };
    const additive = { composite_config: { mode: "sum_all", strategies: [lut, relay] } };
    const sc = run(p, additive, "features=relay_1,relay_2&mode=Night+light");
    expect(scenarioEnergy(sc, 2).active).toBe(2.6);
    expect(scenarioEnergy(sc).energy).toBeNull();
    const extra = { fixed: { power: 5 } };
    expect(
      run(p, { composite_config: { mode: "sum_all", strategies: [lut, relay, extra] } }).model.kind,
    ).toBe("standby");
    expect(
      run(p, { composite_config: { mode: "sum_all", strategies: [effect, lut] } }).model.kind,
    ).toBe("standby");
  });
  it("exposes measured dock activities without inferring standby from charging", () => {
    const dock = profile(DeviceType.VACUUM_ROBOT, CalculationStrategy.COMPOSITE, 2);
    const cfg = {
      composite_config: [
        {
          condition: {
            condition: "state",
            entity_id: "[[entity_by_translation_key:auto_empty_status]]",
            state: ["active"],
          },
          fixed: { power: 400 },
        },
      ],
    };
    const sc = run(dock, cfg, "minutes=1");
    expect(sc.activeLabel).toBe("Emptying");
    expect(sc.hours).toBe(1 / 60);
    expect(run({ ...dock, standbyPower: null }, cfg).model.kind).toBe("rates");
  });
});
