import { DeviceType } from "../../types/DeviceType";
import type { PowerProfile } from "../../types/PowerProfile";
import { hasSwitchStates } from "../../utils/energy";
import { humanizeIdentifier } from "../../utils/profilePresentation";

export type Reading = { label: string; watts: number };
export type Sample = { level: number; watts: number };
type Config = Record<string, unknown>;

export const record = (value: unknown): Config => {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Config)
    : {};
};

export const power = (value: unknown): number | undefined => {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : undefined;
};

export const strategies = (config: Config): Config[] => {
  const composite = config.composite_config;
  const list = Array.isArray(composite) ? composite : record(composite).strategies;
  return Array.isArray(list) ? list.map(record) : [];
};

export const constantWatts = (value: unknown) => {
  const fixed = record(value);
  const watts = power(fixed.power);
  if (watts == null || Object.values(record(fixed.states_power)).some((v) => v !== watts)) return;
  return watts;
};

// Two distinct states of the same sensor can share a day. Each branch must
// describe the whole device, including any overrides such as a camera's "off".
export const fixedModePair = (config: Config): [Reading, Reading] | undefined => {
  const { mode } = record(config.composite_config);
  if (mode !== undefined && mode !== "stop_at_first") return;
  const branches = strategies(config);
  if (branches.length !== 2) return;

  const single = (value: unknown) =>
    Array.isArray(value) && value.length === 1 ? value[0] : value;
  const [first, second] = branches.map((branch) => {
    const condition = record(branch.condition);
    const entity = single(condition.entity_id ?? branch.entity_id ?? "[[entity]]");
    const state = single(condition.state);
    const watts = constantWatts(branch.fixed);
    if (
      condition.condition !== "state" ||
      typeof entity !== "string" ||
      !entity.trim() ||
      typeof state !== "string" ||
      !/^[\w -]+$/u.test(state) ||
      !state.trim() ||
      watts == null
    )
      return;
    const name = humanizeIdentifier(state);
    const label = name === "Day" || name === "Night" ? name + " mode" : name;
    return { entity, attribute: condition.attribute, state, reading: { label, watts } };
  });
  if (!first || !second || first.entity !== second.entity || first.attribute !== second.attribute)
    return;
  const { reading: a } = first;
  const { reading: b } = second;
  if (!a.label || !b.label || a.label === b.label) return;
  // Keep the slider on night mode regardless of the order in model.json.
  return first.state === "day" || first.state === "off" ? [b, a] : [a, b];
};

export const calibration = (config: Config): Sample[] => {
  if (record(config.composite_config).mode === "sum_all") return [];
  const linear = config.linear_config ?? strategies(config).find((row) => row.linear)?.linear;
  const points = record(linear).calibrate;
  if (!Array.isArray(points)) return [];
  return points
    .flatMap((point) => {
      if (typeof point !== "string") return [];
      const match = /^\s*(\d+(?:\.\d+)?)\s*->\s*(\d+(?:\.\d+)?)\s*$/u.exec(point);
      if (!match) return [];
      const level = Number(match[1]),
        watts = Number(match[2]);
      return power(level) != null && power(watts) != null ? [{ level, watts }] : [];
    })
    .sort((a, b) => a.level - b.level);
};

// A composite fan can have a separate speed curve for each operating mode.
// For additive profiles only use an unconditional base curve with optional features off.
export const fanCurves = (config: Config) => {
  const branches = strategies(config);
  const additive = record(config.composite_config).mode === "sum_all";
  if (additive && branches.filter((row) => !row.condition).length !== 1) return [];
  return branches
    .flatMap((row) => {
      if (!row.linear || (additive && row.condition)) return [];
      const points = calibration({ linear_config: row.linear });
      if (points.length < 2 || points.some((p) => p.level > 100)) return [];
      const condition = record(row.condition);
      const conditions =
        condition.condition === "and" && Array.isArray(condition.conditions)
          ? condition.conditions.map(record)
          : [condition];
      const labels: string[] = [];
      for (const item of conditions) {
        if (item.attribute === "oscillating")
          labels.push(item.state ? "Oscillating" : "Stationary");
        else if (item.attribute === "direction" || item.attribute === "preset_mode")
          labels.push(humanizeIdentifier(String(item.state)));
        else if (typeof item.entity_id === "string" && item.entity_id.includes("display_backlight"))
          labels.push("Display on");
        else if (typeof item.entity_id === "string" && item.entity_id.includes("light_brightness"))
          labels.push("Light on");
        else if (row.condition) return [];
      }
      const label = additive ? "Fan only" : labels.join(" · ") || "Standard";
      return [{ label, points }];
    })
    .reverse();
};

const stateName = (state: string) => {
  const [attribute, value] = state.split("|");
  if (attribute === "percentage" && value) return value + "% speed";
  if (attribute === "fan_mode" && value) return "Level " + value;
  if (attribute === "preset_mode" && value) return humanizeIdentifier(value);
  return humanizeIdentifier(state.replace("|", " · "));
};

const fixedStates = (fixed: Config): Reading[] => {
  return Object.entries(record(fixed.states_power)).flatMap(([name, value]) => {
    const watts = power(value);
    return watts == null ? [] : [{ label: stateName(name), watts }];
  });
};

// Only expose whole-station readings. Additive branches can be incremental loads.
const dockStates = (config: Config): Reading[] => {
  if (record(config.composite_config).mode === "sum_all") return [];
  const rows: Reading[] = [];
  for (const branch of strategies(config)) {
    const fixed = record(branch.fixed);
    rows.push(...fixedStates(fixed));
    const watts = power(fixed.power);
    if (watts == null) continue;
    const condition = record(branch.condition);
    const conditions =
      condition.condition === "and" && Array.isArray(condition.conditions)
        ? condition.conditions.map(record)
        : [condition];
    const active = conditions
      .filter((c) => c.state === "on" || (Array.isArray(c.state) && c.state.includes("on")))
      .map((c) => String(c.entity_id));
    const matches = (key: string) => active.some((id) => id.includes(":" + key + "]]"));
    const states = conditions.flatMap((c) => (Array.isArray(c.state) ? c.state : [c.state]));
    let label: string | undefined;
    const single = states.length === 1 ? states[0] : undefined;
    if (
      matches("dust_emptying") ||
      single === "auto_emptying" ||
      (single === "active" && String(condition.entity_id).includes(":auto_empty_status]]"))
    )
      label = "Emptying";
    else if (single === "station_cleaning") label = "Station cleaning";
    else if (matches("mop_washing") || single === "washing") label = "Mop washing";
    else if (states.includes("drying") && conditions.every((c) => c.condition === "state"))
      label = matches("charging_state") ? "Drying + charging" : "Drying";
    else if (matches("mop_drying"))
      label = states.includes("charging") ? "Drying + charging" : "Drying";
    else if (
      states.includes("cleaning") ||
      states.includes("segment_cleaning") ||
      /not is_state\(.+['"]docked['"]\)/u.test(String(condition.value_template))
    )
      label = "Robot away";
    if (label) rows.push({ label, watts });
  }
  return rows;
};

export const operatingStates = (profile: PowerProfile, config: Config): Reading[] => {
  const standby = profile.standbyPower;
  if (hasSwitchStates(profile)) {
    return [
      ...(standby != null ? [{ label: "Off", watts: standby }] : []),
      { label: "On", watts: profile.standbyPowerOn! },
    ];
  }
  if (profile.deviceType === DeviceType.POWER_METER && profile.onlySelfUsage && standby != null)
    return [{ label: "On", watts: standby }];
  const fixed = record(config.fixed_config);
  const states = fixedStates(fixed);
  const fixedPower = power(fixed.power);
  if (fixedPower != null) states.push({ label: "On", watts: fixedPower });
  if (
    profile.deviceType === DeviceType.VACUUM_ROBOT ||
    profile.deviceType === DeviceType.LAWN_MOWER_ROBOT
  ) {
    states.push(...dockStates(config));
  }
  if (profile.deviceType === DeviceType.COVER && profile.standbyPowerOn != null) {
    if (profile.standbyPowerOn === 0 && profile.subProfileCount > 0) return [];
    return [
      ...(standby != null ? [{ label: "Standby", watts: standby }] : []),
      { label: "Actuator", watts: profile.standbyPowerOn },
    ];
  }
  if (standby != null && states.length) {
    states.unshift({
      label:
        profile.deviceType === DeviceType.VACUUM_ROBOT ||
        profile.deviceType === DeviceType.LAWN_MOWER_ROBOT
          ? "Docked standby"
          : "Standby",
      watts: standby,
    });
  }
  return states;
};
