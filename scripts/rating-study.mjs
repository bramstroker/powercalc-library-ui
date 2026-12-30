// Rebuild the 30 November 2026 edition from the last Powercalc commit before 1 December UTC.
// git -C ../powercalc show b5d2ae54b284172d90ec5ead9c573f4c28557ba3:profile_library/library.json | node scripts/rating-study.mjs > datasets/bulb-ratings-2026-11.csv
import { json } from "node:stream/consumers";

import { profilePath } from "../src/utils/urlSlugs.mjs";

const { manufacturers } = await json(process.stdin);

const eligibility = (p) => {
  if (p.linked_profile || /\bcopied from\b/i.test(p.measure_description ?? "")) return "linked";
  if (p.sub_profile_count) return "variants";
  if (p.calculation_strategy !== "lut" || p.measure_method !== "script" || !p.measure_device)
    return "no_scripted_curve";
  if (![120, 230].includes(p.mains_voltage)) return "unknown_voltage";
  if (![p.device_specs.rated_power, p.max_power].every((x) => Number.isFinite(x) && x > 0))
    return "missing_watts";
  return "included";
};

const bulbs = manufacturers.flatMap(({ dir_name, models }) =>
  models
    .filter((p) => p.device_type === "light" && p.device_specs?.form_factor === "bulb")
    .map((profile) => ({ brand: dir_name, profile, analysis: eligibility(profile) })),
);

const counts = new Map();
for (const { profile, analysis } of bulbs) {
  if (analysis !== "included") continue;
  for (const code of new Set(profile.gtin)) counts.set(code, (counts.get(code) ?? 0) + 1);
}

const lines = [
  "manufacturer,model,voltage_v,socket,lumens,rated_w,max_w,analysis,shared_gtin,profile",
];
for (const { brand, profile, analysis } of bulbs) {
  const { id, device_specs: specs, mains_voltage, max_power } = profile;
  const shared =
    analysis === "included" ? profile.gtin?.find((code) => counts.get(code) > 1) : undefined;
  const row = [
    brand,
    id,
    mains_voltage,
    [specs.socket].flat().join("|"),
    specs.lumens,
    specs.rated_power,
    max_power,
    shared ? "shared_barcode" : analysis,
    shared,
    "https://library.powercalc.nl" + profilePath(brand, id),
  ];
  if (row.some((cell) => /[,"\r\n]|^\s*[-+=@]/u.test(String(cell))))
    throw new Error("Unsafe CSV field for " + id);
  lines.push(row.join(","));
}
console.log(lines.join("\n"));
