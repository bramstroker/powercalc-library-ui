// Rebuild the 31 October edition from a local checkout of bramstroker/homeassistant-powercalc:
// node scripts/speaker-study.mjs ../powercalc > datasets/smart-speakers-2026-10.csv
import { execFileSync } from "node:child_process";

import { profilePath } from "../src/utils/urlSlugs.mjs";

const revision = "e19fdff6527d6d286edd32b44a6743d05dfad14f";
const git = (...args) =>
  execFileSync("git", ["-C", process.argv[2], ...args], { encoding: "utf8" });
const files = git(
  "grep",
  "-l",
  '"smart_speaker"',
  revision,
  "--",
  ":(glob)profile_library/*/*/model.json",
);

const lines = [
  "manufacturer,model,form_factor,voltage_v,standby_w,playback_30_percent_w,method,analysis,profile",
];
for (const file of files.trim().split("\n")) {
  const profile = JSON.parse(git("show", file));
  if (profile.device_type !== "smart_speaker") continue;
  const [, brand, model] = file.split("/");
  const form = profile.device_specs?.form_factor;
  const { mains_voltage, standby_power, measure_method } = profile;
  const playback = profile.linear_config?.calibrate
    ?.find((point) => point.startsWith("30 -> "))
    ?.split(" -> ")[1];
  let analysis = "included";
  if (form !== "speaker") analysis = "form_factor";
  else if (![120, 230].includes(mains_voltage)) analysis = "unknown_voltage";
  else if (
    !profile.measure_device ||
    profile.standby_power_estimated ||
    profile.linked_profile ||
    !(standby_power > 0) ||
    !(Number(playback) > 0)
  )
    throw new Error("Unverified measurements for " + model);

  const row = [
    brand,
    model,
    form,
    mains_voltage,
    standby_power,
    playback,
    measure_method,
    analysis,
    "https://library.powercalc.nl" + profilePath(brand, model),
  ];
  if (row.some((cell) => /[,"\r\n]|^\s*[-+=@]/u.test(String(cell))))
    throw new Error("Unsafe CSV field for " + model);
  lines.push(row.join(","));
}
console.log(lines.join("\n"));
