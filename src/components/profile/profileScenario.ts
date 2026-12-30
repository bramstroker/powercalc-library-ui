import type { useScenarioParams } from "../../hooks/useScenarioParams";
import { CalculationStrategy } from "../../types/CalculationStrategy";
import { DeviceType } from "../../types/DeviceType";
import type { PowerProfile } from "../../types/PowerProfile";
import { hasSwitchStates, isPlug } from "../../utils/energy";
import { dailyHours } from "../../utils/energyScenario";

import { nearest } from "./curves";
import type { Reading, Sample } from "./powerStates";
import type { useLightSetting } from "./useLightSetting";

export const isDock = (type: DeviceType) =>
  type === DeviceType.VACUUM_ROBOT || type === DeviceType.LAWN_MOWER_ROBOT;

export const shortActivity = (type: DeviceType) =>
  isDock(type) || type === DeviceType.PRINTER || type === DeviceType.COVER;

export const profileScenario = (
  profile: PowerProfile,
  states: Reading[],
  points: Sample[],
  searchParams: URLSearchParams,
  fanModes: string[] = [],
) => {
  const { deviceType: type, standbyPower, typicalPower } = profile;
  const plug = hasSwitchStates(profile) || isPlug(profile);
  const dock = isDock(type);
  const constant =
    states.length === 1 && states[0].label === "On" && !plug && !shortActivity(type)
      ? states[0]
      : undefined;
  const printerIdle =
    type === DeviceType.PRINTER ? states.find((s) => s.label === "Idle") : undefined;
  const idle =
    typicalPower != null
      ? { label: "Typical power", watts: typicalPower }
      : constant
        ? { label: "Average power", watts: constant.watts }
        : standbyPower != null
          ? {
              label: dock ? "Docked standby" : plug ? "Switch off" : "Standby",
              watts: standbyPower,
            }
          : printerIdle;
  const canSchedule = typicalPower == null && !constant;
  const light =
    canSchedule &&
    type === DeviceType.LIGHT &&
    profile.calculationStrategy === CalculationStrategy.LUT;
  const toggle = canSchedule && hasSwitchStates(profile) && standbyPower != null;
  const calibrated =
    canSchedule &&
    (profile.calculationStrategy === CalculationStrategy.LINEAR || !!fanModes.length) &&
    (type === DeviceType.FAN ||
      type === DeviceType.SMART_SPEAKER ||
      type === DeviceType.GENERIC_IOT ||
      type === DeviceType.TELEVISION) &&
    points.length >= 2 &&
    points.every((p) => p.level <= 100);
  const axis = calibrated
    ? type === DeviceType.FAN
      ? "Fan speed"
      : type === DeviceType.GENERIC_IOT
        ? "Level"
        : "Volume"
    : undefined;
  const modes =
    canSchedule && !plug && !light && !axis && idle
      ? states.filter(
          (state) =>
            state !== idle &&
            !["Standby", "Docked standby"].includes(state.label) &&
            (!dock || (state.label !== "Error" && state.watts !== idle.watts)),
        )
      : [];
  const mode = modes.find((m) => m.label === searchParams.get("mode")) ?? modes[0];
  const interactive = !!(toggle || axis || mode || light);
  const minutes = !!mode && shortActivity(type);
  const duration = searchParams.get("minutes") ?? "";
  // Starting scenarios are editable examples, not measured usage patterns.
  const defaultHours = toggle ? 24 : type === DeviceType.LIGHT || axis ? 4 : 1;
  const defaultMinutes = dock ? 0 : type === DeviceType.COVER ? 2 : 10;
  const hours = !interactive
    ? 0
    : minutes
      ? /^(?:[0-9]|[1-5][0-9]|60)$/u.test(duration)
        ? Number(duration) / 60
        : defaultMinutes / 60
      : dailyHours(searchParams, defaultHours);
  const quantity = searchParams.get("count") ?? "";
  const count = light && /^(?:[1-9]|[1-9][0-9])$/u.test(quantity) ? Number(quantity) : 1;
  const levels = points.map((p) => p.level);
  const target = searchParams.get("level");
  const level = axis
    ? nearest(
        levels,
        target && /^\d+(?:\.\d+)?$/u.test(target)
          ? Number(target)
          : type === DeviceType.FAN
            ? 50
            : 30,
      )
    : undefined;
  const activeLabel = toggle
    ? "Switch on"
    : type === DeviceType.LIGHT
      ? "Light on"
      : type === DeviceType.TELEVISION
        ? "Watching TV"
        : axis === "Volume"
          ? "Playback"
          : (mode?.label ?? "Running");
  const activeWatts = toggle
    ? profile.standbyPowerOn
    : axis
      ? points.find((p) => p.level === level)?.watts
      : mode?.watts;
  return {
    idle,
    constant,
    plug,
    dock,
    light,
    toggle,
    axis,
    fanModes,
    modes,
    mode,
    interactive,
    minutes,
    defaultHours,
    defaultMinutes,
    hours,
    count,
    levels,
    level,
    activeLabel,
    activeWatts,
  };
};

export type ChartControls = {
  position: number;
  setPosition: (value: number) => void;
  mode?: string;
  kelvin?: number;
  hue?: number;
  saturation?: number;
};

export const chartControls = (
  scenario: ReturnType<typeof profileScenario>,
  setting: ReturnType<typeof useLightSetting>,
  params: ReturnType<typeof useScenarioParams>,
): ChartControls | undefined => {
  if (scenario.axis && scenario.level != null)
    return {
      position: scenario.level,
      setPosition: (value) => params.change("level", String(nearest(scenario.levels, value))),
    };
  if (!scenario.light || setting.level == null) return;
  return {
    mode: setting.mode,
    position: setting.brightness,
    setPosition: (value) =>
      params.change("brightness", String(Math.max(1, Math.min(100, Math.round(value)))), "75"),
    kelvin: setting.kelvin,
    hue: setting.hue,
    saturation: setting.saturation,
  };
};
