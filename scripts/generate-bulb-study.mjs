// Rebuild the frozen sample with the /library/full export from 29 December 2026:
// node scripts/generate-bulb-study.mjs path/to/library.json > datasets/smart-bulbs-2026-12.csv
import { readFile } from "node:fs/promises";

import { profilePath } from "../src/utils/urlSlugs.mjs";

const { manufacturers } = JSON.parse(await readFile(process.argv[2], "utf8"));

const eligibility = (profile) => {
  if (profile.standby_power_estimated) return "estimated";
  if (profile.linked_profile || /\bcopied from\b/i.test(profile.measure_description ?? ""))
    return "linked";
  if (![120, 230].includes(profile.mains_voltage)) return "unknown_voltage";
  if (profile.sub_profile_count) return "variants";
  if (
    !profile.measure_device ||
    !Number.isFinite(profile.standby_power) ||
    profile.standby_power <= 0
  )
    return "unverified";
  return "included";
};

const bulbs = manufacturers.flatMap(({ dir_name, models }) =>
  models
    .filter((p) => p.device_type === "light" && p.device_specs?.form_factor === "bulb")
    .map((profile) => ({ brand: dir_name, profile, analysis: eligibility(profile) })),
);

// Where two otherwise eligible profiles have a common retail barcode we cannot
// identify which hardware revision is in the box. Drop both instead of choosing one.
const counts = new Map();
for (const { profile, analysis } of bulbs) {
  if (analysis !== "included") continue;
  for (const code of new Set(profile.gtin)) counts.set(code, (counts.get(code) ?? 0) + 1);
}

const lines = [
  "manufacturer,model,voltage_v,socket,lumens,standby_w,max_w,method,analysis,shared_gtin,profile",
];
for (const { brand, profile, analysis } of bulbs) {
  const {
    id,
    device_specs: specs,
    mains_voltage,
    standby_power,
    max_power,
    measure_method,
  } = profile;
  const shared =
    analysis === "included" ? profile.gtin?.find((code) => counts.get(code) > 1) : undefined;
  const row = [
    brand,
    id,
    mains_voltage,
    [specs.socket].flat().join("|"),
    specs.lumens,
    standby_power,
    max_power,
    measure_method,
    shared ? "shared_barcode" : analysis,
    shared,
    "https://library.powercalc.nl" + profilePath(brand, id),
  ];
  // The study reader expects simple fields. Stop if a new catalogue needs CSV escaping.
  if (row.some((cell) => /[,"\r\n]|^\s*[-+=@]/u.test(String(cell))))
    throw new Error("Unsafe CSV field for " + id);
  lines.push(row.join(","));
}
console.log(lines.join("\n"));
