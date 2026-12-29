import { describe, expect, it } from "vitest";

import { DeviceType } from "../../types/DeviceType";
import type { PowerProfile } from "../../types/PowerProfile";

import { calibration, operatingStates } from "./powerStates";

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

it("labels per-switch consumption without adding appliance power", () => {
  const profile = { deviceType: DeviceType.SMART_SWITCH, onlySelfUsage: true } as PowerProfile;
  expect(
    operatingStates(profile, { multi_switch_config: { power: 0.725, power_off: 0.225 } }),
  ).toEqual([
    { label: "One switch off", watts: 0.225 },
    { label: "One switch on", watts: 0.725 },
  ]);
});
