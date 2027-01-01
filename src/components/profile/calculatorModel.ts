import { CalculationStrategy } from "../../types/CalculationStrategy";
import { DeviceType } from "../../types/DeviceType";
import type { PowerProfile } from "../../types/PowerProfile";
import { hasSwitchStates, isPlug } from "../../utils/energy";
import { humanizeIdentifier } from "../../utils/profilePresentation";

import {
  calibration,
  constantWatts,
  fanCurves,
  fixedModePair,
  operatingStates,
  power,
  record,
  strategies,
  type Reading,
  type Sample,
} from "./powerStates";

type Config = Record<string, unknown>;
export type ModePair = [Reading, Reading];
type Feature = Reading & { key: string };
type Curve = { axis: string; label: string; initial: number; points: Sample[] };

export type CalculatorModel =
  | { kind: "typical" | "constant" | "standby"; idle: Reading }
  | { kind: "rates"; idle?: undefined }
  | { kind: "toggle"; idle: Reading; watts: number }
  | { kind: "multiSwitch"; idle: Reading; perRelay: number; limit?: number }
  | { kind: "dual"; idle: Reading; active: Reading }
  | { kind: "modes"; idle: Reading; modes: Reading[]; minutes?: number; defaultHours: number }
  | { kind: "curve"; idle?: Reading; curve: Curve; features: Feature[] }
  | { kind: "light"; idle?: Reading; features: Feature[]; effects: Reading[]; assembly: boolean };

export const isDock = (type: DeviceType) =>
  type === DeviceType.VACUUM_ROBOT || type === DeviceType.LAWN_MOWER_ROBOT;

export const shortActivity = (type: DeviceType) =>
  isDock(type) || type === DeviceType.PRINTER || type === DeviceType.COVER;

const resolveRelays = (config: Config, idle: Reading): CalculatorModel | undefined => {
  const { power: increment, power_off, entities } = record(config.multi_switch_config);
  const perRelay = power(increment);
  // A non-zero off draw requires the total channel count, not just the active count.
  if (!perRelay || (power_off != null && power_off !== 0)) return;
  const limit = Array.isArray(entities) && entities.length ? entities.length : undefined;
  return { kind: "multiSwitch", idle, perRelay, limit };
};

// Optional loads only accompany a measured base during the scheduled hours.
// Omit compound conditions, templates and optional curves we cannot evaluate.
const additiveFeatures = (config: Config): Feature[] => {
  if (record(config.composite_config).mode !== "sum_all") return [];
  return strategies(config).flatMap((branch): Feature[] => {
    const condition = record(branch.condition);
    const watts = constantWatts(branch.fixed);
    if (!watts || condition.condition !== "state") return [];
    if (condition.attribute === "oscillating" && condition.state === true)
      return [{ key: "oscillating", label: "Oscillation", watts }];
    const key = /^\[\[entity_by_translation_key:(\w+)\]\]$/u.exec(String(condition.entity_id))?.[1];
    if (!key || condition.state !== "on" || condition.attribute) return [];
    return [{ key, label: humanizeIdentifier(key), watts }];
  });
};

const resolveLight = (
  profile: PowerProfile,
  config: Config,
  idle?: Reading,
): CalculatorModel | undefined => {
  const assembly = profile.deviceType === DeviceType.SMART_DIMMER && profile.subProfileCount > 0;
  if (!assembly && profile.deviceType !== DeviceType.LIGHT) return;
  if (profile.calculationStrategy === CalculationStrategy.LUT)
    return { kind: "light", idle, features: [], effects: [], assembly };
  if (profile.calculationStrategy !== CalculationStrategy.COMPOSITE || !idle) return;

  const branches = strategies(config);
  const bases = branches.filter((b) => b.lut && !b.condition && !b.entity_id);
  if (bases.length !== 1) return;
  const { mode } = record(config.composite_config);
  if (mode === "sum_all") {
    const groups = branches.filter((b) => b.multi_switch && !b.condition);
    if (groups.length !== 1) return;
    const relay = record(groups[0].multi_switch);
    const watts = power(relay.power);
    const entities = relay.entities;
    if (!Array.isArray(entities) || !entities.length || !watts || relay.power_off !== 0) return;
    // Only ignore external loads on the listed relays and the display's own
    // off reading. An additional base load would change the entire estimate.
    for (const branch of branches) {
      if (branch === bases[0] || branch === groups[0]) continue;
      const fixed = record(branch.fixed);
      const states = record(fixed.states_power);
      if (branch.condition || fixed.power != null || Object.keys(states).length !== 1) return;
      if (entities.includes(branch.entity_id) && states.on != null) continue;
      if (branch.entity_id || states.off !== idle.watts) return;
    }
    // The LUT covers the display. Only the relay increments belong to the device.
    const features = entities.map((_, i) => ({
      key: "relay_" + (i + 1),
      label: "Relay " + (i + 1),
      watts,
    }));
    return { kind: "light", idle, features, effects: [], assembly: false };
  }
  if ((mode != null && mode !== "stop_at_first") || branches.at(-1) !== bases[0]) return;
  const effects: Reading[] = [];
  for (const branch of branches.slice(0, -1)) {
    const c = record(branch.condition);
    const watts = constantWatts(branch.fixed);
    if (
      c.condition !== "state" ||
      c.attribute !== "effect" ||
      typeof c.state !== "string" ||
      watts == null
    )
      return;
    effects.push({ label: c.state, watts });
  }
  return { kind: "light", idle, effects, features: [], assembly: false };
};

const resolveCurve = (type: DeviceType, points: Sample[]): Curve | undefined => {
  if (points.length < 2) return;
  if (type === DeviceType.LIGHT && points.at(-1)?.level === 255) {
    const brightness = points.map(({ level, watts }) => ({
      level: Math.max(1, Math.round((level * 100) / 255)),
      watts,
    }));
    if (new Set(brightness.map((p) => p.level)).size !== brightness.length) return;
    return { axis: "Brightness", label: "Light on", initial: 75, points: brightness };
  }
  if (points.some((p) => p.level > 100)) return;
  switch (type) {
    case DeviceType.FAN:
      return { axis: "Fan speed", label: "Running", initial: 50, points };
    case DeviceType.GENERIC_IOT:
      return { axis: "Level", label: "Running", initial: 30, points };
    case DeviceType.SMART_SPEAKER:
      return { axis: "Volume", label: "Playback", initial: 30, points };
    case DeviceType.TELEVISION:
      return { axis: "Volume", label: "Watching TV", initial: 30, points };
    default:
      return;
  }
};

const resolveStates = (
  type: DeviceType,
  states: Reading[],
  idle?: Reading,
): CalculatorModel | undefined => {
  if (!idle) return;
  const modes = states.filter(
    (s) =>
      s !== idle &&
      !["Standby", "Docked standby"].includes(s.label) &&
      (!isDock(type) || (s.label !== "Error" && s.watts !== idle.watts)),
  );
  if (!modes.length) return;
  const minutes = isDock(type)
    ? 0
    : type === DeviceType.COVER
      ? 2
      : type === DeviceType.PRINTER
        ? 10
        : undefined;
  if (type === DeviceType.LIGHT && modes.length === 1 && modes[0].label === "On")
    return { kind: "modes", idle, modes: [{ ...modes[0], label: "Light on" }], defaultHours: 4 };
  return { kind: "modes", idle, modes, minutes, defaultHours: 1 };
};

// Resolve the available measurements independently of URL settings or React.
export const resolveCalculator = (
  profile: PowerProfile,
  config: Config,
  variantPair?: ModePair,
) => {
  const { deviceType: type, calculationStrategy: strategy, typicalPower } = profile;
  const standby = power(profile.standbyPower);
  const plug = hasSwitchStates(profile) || isPlug(profile);
  const dock = isDock(type);
  const states = operatingStates(profile, config);
  const fans =
    type === DeviceType.FAN && strategy === CalculationStrategy.COMPOSITE ? fanCurves(config) : [];
  const points = calibration(config);
  const idle =
    standby != null
      ? { label: dock ? "Docked standby" : plug ? "Switch off" : "Standby", watts: standby }
      : type === DeviceType.PRINTER
        ? states.find((s) => s.label === "Idle")
        : undefined;

  const select = (): CalculatorModel => {
    if (typicalPower != null)
      return { kind: "typical", idle: { label: "Typical power", watts: typicalPower } };
    if (variantPair) return { kind: "dual", active: variantPair[0], idle: variantPair[1] };
    if (strategy === CalculationStrategy.MULTI_SWITCH && idle) {
      const relay = resolveRelays(config, idle);
      if (relay) return relay;
    }
    const light = resolveLight(profile, config, idle);
    if (light) return light;
    if (hasSwitchStates(profile) && idle)
      return { kind: "toggle", idle, watts: profile.standbyPowerOn! };
    if (!plug && !shortActivity(type)) {
      if (states.length === 1 && states[0].label === "On")
        return { kind: "constant", idle: { label: "Average power", watts: states[0].watts } };
      if (strategy === CalculationStrategy.COMPOSITE && !idle && !states.length) {
        const pair = fixedModePair(config);
        if (pair) return { kind: "dual", active: pair[0], idle: pair[1] };
      }
    }
    if (strategy === CalculationStrategy.LINEAR || fans.length) {
      const curve = resolveCurve(type, fans[0]?.points ?? points);
      if (curve) return { kind: "curve", curve, idle, features: additiveFeatures(config) };
    }
    const modes = !plug && resolveStates(type, states, idle);
    if (modes) return modes;
    return idle ? { kind: "standby", idle } : { kind: "rates" };
  };
  return { model: select(), states, plug, dock, fans, points };
};
