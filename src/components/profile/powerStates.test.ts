import { describe, expect, it } from "vitest";

import { DeviceType } from "../../types/DeviceType";
import type { PowerProfile } from "../../types/PowerProfile";

import { calibration, fanCurves, fixedModePair, operatingStates } from "./powerStates";

describe("composite profiles with two fixed modes", () => {
  const day = {
    condition: { condition: "state", entity_id: "sensor.camera_mode", state: "day" },
    fixed: { power: 1.9, states_power: { off: 1.9 } },
  };
  const night = { condition: { ...day.condition, state: "night" }, fixed: { power: 4.5 } };

  it("uses the same slider for either order and both configuration formats", () => {
    const readings = [
      { label: "Night mode", watts: 4.5 },
      { label: "Day mode", watts: 1.9 },
    ];
    expect(fixedModePair({ composite_config: [night, day] })).toEqual(readings);
    expect(
      fixedModePair({
        composite_config: { mode: "stop_at_first", strategies: [day, night] },
      }),
    ).toEqual(readings);
  });

  it("supports other state names and zero power", () => {
    const off = { condition: { ...day.condition, state: "off" }, fixed: { power: 0 } };
    const on = { condition: { ...day.condition, state: "on" }, fixed: { power: 5 } };
    expect(fixedModePair({ composite_config: [off, on] })).toEqual([
      { label: "On", watts: 5 },
      { label: "Off", watts: 0 },
    ]);
  });

  it("skips additive, ambiguous and variable readings", () => {
    for (const composite_config of [
      { mode: "sum_all", strategies: [day, night] },
      [day],
      [day, night, { fixed: { power: 1 } }],
      [day, day],
      [day, { ...night, condition: { ...night.condition, entity_id: "sensor.other" } }],
      [day, { ...night, condition: { ...night.condition, attribute: "mode" } }],
      [day, { ...night, fixed: { power: "{{ load }}" } }],
      [day, { ...night, fixed: { power: 4.5, states_power: { off: 1 } } }],
      [day, { ...night, fixed: { power: -1 } }],
    ])
      expect(fixedModePair({ composite_config })).toBeUndefined();
  });
});

describe("power measurements", () => {
  const vacuum = { deviceType: DeviceType.VACUUM_ROBOT, standbyPower: 2 } as PowerProfile;
  const strategies = [
    { condition: { state: ["cleaning", "returning"] }, fixed: { power: 0.3 } },
    {
      condition: { entity_id: "[[entity_by_translation_key:dust_emptying]]", state: "on" },
      fixed: { power: 510 },
    },
    { linear: { calibrate: ["100 -> 5", "0 -> 20.1", "unavailable", "10 -> -1"] } },
  ];
  it("separates a docked robot from an empty station and charging", () => {
    const config = { composite_config: strategies };
    expect(operatingStates(vacuum, config)).toEqual([
      { label: "Docked standby", watts: 2 },
      { label: "Robot away", watts: 0.3 },
      { label: "Emptying", watts: 510 },
    ]);
    expect(calibration(config)).toEqual([
      { level: 0, watts: 20.1 },
      { level: 100, watts: 5 },
    ]);
  });
  it("does not present additive branches as standalone totals", () => {
    expect(calibration({ composite_config: { mode: "sum_all", strategies } })).toEqual([]);
    expect(operatingStates(vacuum, { composite_config: { mode: "sum_all", strategies } })).toEqual(
      [],
    );
  });
  it("keeps the two switch states even for zero standby", () => {
    expect(
      operatingStates(
        {
          deviceType: DeviceType.SMART_SWITCH,
          standbyPower: 0,
          standbyPowerOn: 0.3,
        } as PowerProfile,
        {},
      ),
    ).toEqual([
      { label: "Off", watts: 0 },
      { label: "On", watts: 0.3 },
    ]);
  });
  it("uses only numeric readings and never evaluates Home Assistant templates", () => {
    expect(
      operatingStates({ deviceType: DeviceType.FAN } as PowerProfile, {
        fixed_config: {
          states_power: { "percentage|50": 2, "preset_mode|sleep": 0, other: "{{ load }}" },
        },
      }),
    ).toEqual([
      { label: "50% speed", watts: 2 },
      { label: "Sleep", watts: 0 },
    ]);
  });
});

describe("fan operating modes", () => {
  const linear = { calibrate: ["0 -> 1", "50 -> 5", "100 -> 10"] };
  it("uses only the unconditional base speed curve for additive fans", () => {
    const conditional = { condition: { state: "on" }, linear };
    expect(fanCurves({ composite_config: { mode: "sum_all", strategies: [conditional] } })).toEqual(
      [],
    );
    const base = fanCurves({
      composite_config: { mode: "sum_all", strategies: [{ linear }, conditional] },
    });
    expect(base.map((row) => row.label)).toEqual(["Fan only"]);
    expect(base[0].points[1].watts).toBe(5);
  });
  it("keeps measured mode curves separate", () => {
    const composite_config = [
      { condition: { attribute: "oscillating", state: true }, linear },
      { linear: { calibrate: ["0 -> 1", "50 -> 3"] } },
    ];
    expect(fanCurves({ composite_config }).map((row) => [row.label, row.points[1].watts])).toEqual([
      ["Standard", 3],
      ["Oscillating", 5],
    ]);
  });
});

it("exposes movement on a cover only for its moving variants", () => {
  const cover = {
    deviceType: DeviceType.COVER,
    standbyPower: 0.12,
    standbyPowerOn: 0,
    subProfileCount: 3,
  } as PowerProfile;
  expect(operatingStates(cover, {})).toEqual([]);
  expect(operatingStates({ ...cover, standbyPowerOn: 0.4 }, {})).toEqual([
    { label: "Standby", watts: 0.12 },
    { label: "Actuator", watts: 0.4 },
  ]);
});
