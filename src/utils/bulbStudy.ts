import csv from "../../datasets/smart-bulbs-2026-12.csv?raw";

import { median } from "./energy";

// The export script guarantees that fields cannot contain commas or newlines.
export const rows = csv
  .trim()
  .split(/\r?\n/)
  .slice(1)
  .map((line) => {
    const [brand, model, voltage, socket, lumens, standby, peak, , analysis, sharedBarcode, url] =
      line.split(",");
    return {
      brand,
      model,
      voltage: voltage ? Number(voltage) : null,
      socket,
      lumens: lumens ? Number(lumens) : null,
      standby: Number(standby),
      peak: peak ? Number(peak) : null,
      analysis,
      sharedBarcode,
      path: new URL(url).pathname,
    };
  });

export const sample = rows.filter((row) => row.analysis === "included");
export const medianWatts = median(sample.map((row) => row.standby))!;
export const peers = sample.filter(
  (row) => row.voltage === 230 && row.socket === "E27" && row.lumens === 806,
);
const paired = sample.flatMap(({ standby, peak }) =>
  // Whole milliwatts preserve exact ties such as 0.30 W for 23 h and 6.90 W for 1 h.
  peak == null ? [] : [{ standby: Math.round(standby * 1000), peak: Math.round(peak * 1000) }],
);

export const compareDailyUse = (minutesLit: number) => {
  let standby = 0,
    equal = 0;
  for (const row of paired) {
    const difference = (1440 - minutesLit) * row.standby - minutesLit * row.peak;
    if (difference > 0) standby++;
    else if (difference === 0) equal++;
  }
  return { standby, equal, lit: paired.length - standby - equal, total: paired.length };
};
