import csv from "../../datasets/smart-speakers-2026-10.csv?raw";

import { annualKwh, median } from "./energy";

// The export script rejects fields that need CSV quoting.
export const rows = csv
  .trim()
  .split(/\r?\n/)
  .slice(1)
  .map((line) => {
    const [brand, model, form, voltage, standby, playback, , analysis, url] = line.split(",");
    return {
      brand,
      model,
      form,
      voltage: voltage ? Number(voltage) : null,
      standby: Number(standby),
      playback: playback ? Number(playback) : null,
      analysis,
      path: new URL(url).pathname,
    };
  });

export const sample = rows.flatMap((row) =>
  row.analysis === "included" && row.playback !== null ? [{ ...row, playback: row.playback }] : [],
);
export const medianWatts = median(sample.map((row) => row.standby))!;

export const speakerUse = (speaker: (typeof sample)[number], hours: number) => {
  const standby = annualKwh(speaker.standby, 24 - hours);
  const playback = annualKwh(speaker.playback, hours);
  return { standby, playback, total: standby + playback };
};

export const listeningSchedule = (hours: number) => {
  const energy = sample.map((row) => speakerUse(row, hours));
  return {
    moreInStandby: energy.filter((row) => row.standby > row.playback).length,
    standbyPercent: Math.round(100 * median(energy.map((row) => row.standby / row.total))!),
  };
};
