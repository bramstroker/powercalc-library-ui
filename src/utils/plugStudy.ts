import csv from "../../datasets/smart-plugs-2026-12.csv?raw";

import { annualKwh, median } from "./energy";

// Frozen, comma-free fields so the downloadable file and the published analysis stay in sync.
export const sample = csv
  .trim()
  .split(/\r?\n/)
  .slice(1)
  .flatMap((line) => {
    const [brand, model, voltage, radios, off, on, , status, url] = line.split(",");
    if (status !== "included") return [];
    return [
      {
        brand,
        model,
        voltage: Number(voltage),
        radios: radios.split("|"),
        off: Number(off),
        on: Number(on),
        path: new URL(url).pathname,
      },
    ];
  });

export const scheduledUse = (hoursOn: number) =>
  median(sample.map((plug) => annualKwh(plug.on, hoursOn) + annualKwh(plug.off, 24 - hoursOn)))!;

export const medianOff = median(sample.map((p) => p.off))!;
export const medianOn = median(sample.map((p) => p.on))!;
export const networkSample = (radio: "zigbee" | "wifi") => {
  const rows = sample.filter((p) => p.voltage === 230 && p.radios.includes(radio));
  return {
    count: rows.length,
    off: median(rows.map((p) => p.off))!,
    on: median(rows.map((p) => p.on))!,
  };
};
