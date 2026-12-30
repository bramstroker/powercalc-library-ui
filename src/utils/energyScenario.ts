import { annualKwh } from "./energy";

export const dailyHours = (params: URLSearchParams, fallback = 24) => {
  const value = params.get("hours") ?? "";
  return /^(?:(?:[0-9]|1[0-9]|2[0-3])(?:\.5)?|24)$/u.test(value) ? Number(value) : fallback;
};

// Only plug comparisons model a daily schedule. In particular Shelly relays compare off power.
export const hasPlugSchedule = (group: string) =>
  group === "smart-plugs" || group === "zigbee-vs-wifi";

export const withPlugHours = (path: string, hours: number) => {
  const [pathname, query] = path.split("?");
  const params = new URLSearchParams(query);
  if (hours === 24) params.delete("hours");
  else params.set("hours", String(hours));
  return params.size ? pathname + "?" + params : pathname;
};

// An unknown draw can only be omitted for a state the device never enters.
export const dailySchedule = (
  idleWatts: number | undefined,
  activeWatts: number | undefined,
  hours: number,
  count = 1,
) => {
  if (
    !Number.isFinite(hours) ||
    hours < 0 ||
    hours > 24 ||
    !Number.isInteger(count) ||
    count < 1 ||
    (hours < 24 && idleWatts == null) ||
    (hours > 0 && activeWatts == null)
  )
    return null;
  const idle = annualKwh(idleWatts ?? 0, 24 - hours) * count;
  const active = annualKwh(activeWatts ?? 0, hours) * count;
  if (![idle, active].every((n) => Number.isFinite(n) && n >= 0)) return null;
  return { idle, active, total: idle + active };
};

export const formatEnergy = (kwh: number) =>
  kwh > 0 && kwh < 0.01 ? "< 0.01 kWh" : kwh.toFixed(2) + " kWh";
