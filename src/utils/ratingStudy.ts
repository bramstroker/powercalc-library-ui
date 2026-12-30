import csv from "../../datasets/bulb-ratings-2026-11.csv?raw";

import { median } from "./energy";

// scripts/rating-study.mjs rejects commas and newlines in individual fields.
export const rows = csv
  .trim()
  .split(/\r?\n/)
  .slice(1)
  .map((line) => {
    const [brand, model, voltage, socket, lumens, rated, peak, analysis, , url] = line.split(",");
    return {
      brand,
      model,
      voltage: Number(voltage),
      socket,
      lumens: Number(lumens),
      rated: Number(rated),
      peak: Number(peak),
      analysis,
      path: new URL(url).pathname,
    };
  });

export const sample = rows.filter((row) => row.analysis === "included");
export const medianPercent = median(sample.map(({ peak, rated }) => (100 * peak) / rated))!;
export const peers = sample.filter(
  (row) => row.voltage === 230 && row.socket === "E27" && row.lumens === 806 && row.rated === 9,
);

export const compareRatings = (percent: number) => {
  let below = 0;
  let above = 0;
  for (const { peak, rated } of sample) {
    // Compare in whole milliwatts to keep readings exactly on a boundary inside the band.
    const reference = Math.round(rated * 1000);
    const reading = Math.round(peak * 1000);
    if (reading * 100 < reference * (100 - percent)) below++;
    if (reading * 100 > reference * (100 + percent)) above++;
  }
  return { below, within: sample.length - below - above, above };
};
