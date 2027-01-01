import type { useScenarioParams } from "../../hooks/useScenarioParams";
import { dailyHours, dailySchedule } from "../../utils/energyScenario";

import type { CalculatorModel, resolveCalculator } from "./calculatorModel";
import { nearest } from "./curves";
import type { useLightSetting } from "./useLightSetting";

const activeReading = (model: CalculatorModel, params: URLSearchParams, measured?: number) => {
  switch (model.kind) {
    case "toggle":
      return { label: "Switch on", watts: model.watts };
    case "multiSwitch": {
      const input = params.get("relays") ?? "";
      const value = /^[1-9]\d?$/u.test(input) ? Number(input) : 1;
      const relays = model.limit && value > model.limit ? 1 : value;
      const watts = model.idle.watts + relays * model.perRelay;
      return {
        label: relays === 1 ? "1 relay on" : relays + " relays on",
        watts: Number(watts.toFixed(8)),
        relays,
      };
    }
    case "dual":
      return model.active;
    case "modes":
      return model.modes.find((m) => m.label === params.get("mode")) ?? model.modes[0];
    case "curve":
      return { label: model.curve.label, watts: measured };
    case "light":
      return (
        model.effects.find((m) => m.label === params.get("mode")) ?? {
          label: model.features.length ? "Display on" : "Light on",
          watts: undefined,
        }
      );
    default:
      return;
  }
};

// Starting schedules are editable examples, not measured usage patterns.
const defaultDurations = {
  toggle: 24,
  multiSwitch: 24,
  dual: 12,
  light: 4,
  curve: 4,
  standby: 0,
  typical: 0,
  constant: 0,
  rates: 0,
};

export const profileScenario = (
  calculator: ReturnType<typeof resolveCalculator>,
  params: URLSearchParams,
) => {
  const { model, states, plug, dock, fans } = calculator;
  const curve = model.kind === "curve" ? model.curve : undefined;
  const fan = fans.find((row) => row.label === params.get("fan")) ?? fans[0];
  const points = fan?.points ?? curve?.points ?? calculator.points;
  const levels = points.map((p) => p.level);
  const target = params.get("level");
  const level = curve
    ? nearest(levels, target && /^\d+(?:\.\d+)?$/u.test(target) ? Number(target) : curve.initial)
    : undefined;
  const mode = activeReading(model, params, points.find((p) => p.level === level)?.watts);
  const toggle = model.kind === "toggle";
  const light = model.kind === "light";
  const lookup = light && mode?.watts == null;
  const interactive = !!mode;
  const minutes = model.kind === "modes" && model.minutes != null;
  const defaultMinutes = model.kind === "modes" ? (model.minutes ?? 0) : 0;
  const defaultHours = model.kind === "modes" ? model.defaultHours : defaultDurations[model.kind];
  const duration = params.get("minutes") ?? "";
  const hours = !interactive
    ? 0
    : minutes
      ? (/^(?:[0-9]|[1-5][0-9]|60)$/u.test(duration) ? Number(duration) : defaultMinutes) / 60
      : dailyHours(params, defaultHours);
  const quantity = params.get("count") ?? "";
  const multiple = light && !model.assembly && !model.features.length;
  const count = multiple && /^[1-9]\d?$/u.test(quantity) ? Number(quantity) : 1;
  const features = model.kind === "curve" || light ? model.features : [];
  const selected = (params.get("features") ?? "").split(",");
  const enabled = features.filter((f) => selected.includes(f.key));
  return {
    model,
    states,
    points,
    plug,
    dock,
    idle: model.idle,
    constant: model.kind === "constant",
    toggle,
    light,
    lookup,
    multiple,
    axis: curve?.axis,
    level,
    levels,
    fanModes: fans.map((f) => f.label),
    modes: model.kind === "modes" ? model.modes : [],
    mode,
    interactive,
    minutes,
    defaultHours,
    defaultMinutes,
    hours,
    count,
    activeLabel: mode?.label,
    activeWatts: mode?.watts,
    relays: mode && "relays" in mode ? mode.relays : undefined,
    features,
    enabled,
  };
};

export const scenarioEnergy = (
  scenario: ReturnType<typeof profileScenario>,
  lightWatts?: number,
) => {
  const { idle, hours, count, enabled } = scenario;
  const base = scenario.lookup ? lightWatts : scenario.activeWatts;
  const active =
    base == null || !enabled.length
      ? base
      : Number(enabled.reduce((sum, f) => sum + f.watts, base).toFixed(8));
  return { active, energy: dailySchedule(idle?.watts, active, hours, count) };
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
  if (!scenario.lookup || setting.level == null) return;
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
