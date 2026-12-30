import type { Sample } from "./powerStates";

export const ordered = (values: number[]) => [...new Set(values)].sort((a, b) => a - b);
export const nearest = (values: number[], value: number) => {
  return values.reduce((best, n) => (Math.abs(n - value) < Math.abs(best - value) ? n : best));
};

export type Curve = {
  name: string;
  samples: Sample[];
  hue?: number;
  saturation?: number;
  kelvin?: number;
};
export const parseCurves = (csv: string): Curve[] => {
  const [header, ...lines] = csv.trim().split(/\r?\n/u);
  if (!["bri,mired,watt", "bri,hue,sat,watt", "bri,watt", "effect,bri,watt"].includes(header))
    return [];
  const columns = header.split(",").length;
  const curves = new Map<string, Curve>();
  for (const line of lines) {
    const fields = line.split(",");
    if (fields.length !== columns || fields.some((f) => !f.trim())) continue;
    const effect = header.startsWith("effect,") ? fields.shift() : undefined;
    const numbers = fields.map(Number);
    const [level, first, second] = numbers;
    const watts = numbers[numbers.length - 1];
    if (!numbers.every(Number.isFinite) || level < 0 || level > 255 || watts < 0) continue;
    let meta: Omit<Curve, "samples"> = { name: effect ?? "Brightness" };
    if (header.includes("mired")) {
      if (first <= 0) continue;
      const kelvin = Math.round(1_000_000 / first);
      meta = { name: kelvin + " K", kelvin };
    } else if (header.includes("hue")) {
      const hue = Math.round((first / 65535) * 360),
        saturation = Math.round((second / 255) * 100);
      meta = { name: hue + "° · " + saturation + "%", hue, saturation };
    }
    const key = fields.slice(1, -1).join(",") + ":" + (effect ?? "");
    const curve = curves.get(key) ?? { ...meta, samples: [] };
    curve.samples.push({ level: (level / 255) * 100, watts });
    curves.set(key, curve);
  }
  return [...curves.values()]
    .filter((c) => c.samples.length > 1)
    .map((c) => ({ ...c, samples: c.samples.sort((a, b) => a.level - b.level) }));
};

export const envelope = (curves: Curve[]) => {
  const range = new Map<number, { level: number; min: number; max: number }>();
  for (const { samples } of curves)
    for (const { level, watts } of samples) {
      const item = range.get(level) ?? { level, min: watts, max: watts };
      item.min = Math.min(item.min, watts);
      item.max = Math.max(item.max, watts);
      range.set(level, item);
    }
  return [...range.values()].sort((a, b) => a.level - b.level);
};

export const curveAxes = (curves: Curve[], temperature: number, color: number, sat: number) => {
  const temperatures = ordered(curves.flatMap((c) => c.kelvin ?? []));
  const hues = ordered(curves.flatMap((c) => c.hue ?? []));
  const kelvin = temperatures.length ? nearest(temperatures, temperature) : undefined;
  const hue = hues.length ? nearest(hues, color) : undefined;
  const saturations = ordered(curves.flatMap((c) => (c.hue === hue ? (c.saturation ?? []) : [])));
  const saturation = saturations.length ? nearest(saturations, sat) : undefined;
  return { temperatures, kelvin, hues, hue, saturations, saturation };
};
