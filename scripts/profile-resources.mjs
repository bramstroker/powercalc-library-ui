import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { DEFAULT_LIBRARY_API_URL } from "./generate-sitemap.mjs";

const output = new URL("../src/config/profileResources.json", import.meta.url);
const zigbeeCatalogue =
  "https://raw.githubusercontent.com/Koenkk/zigbee2mqtt.io/master/docs/supported-devices/README.md";
const blakadderCatalogue = "https://zigbee.blakadder.com/all.html";

// Directory names differ from the vendor names used in the two catalogues.
const vendors = new Map([
  ["3a smarthome", "Nue / 3A"],
  ["mercator ikuu", "Mercator Ikuü"],
  ["mueller-licht", "Muller Licht"],
  ["paulmann licht", "Paulmann"],
  ["signify", "Philips"],
]);

// Explicit selections for shared IDs. Values must still exist in the source catalogue.
const overrides = new Map([
  ["ikea/LED1836G9", { blakadder: "Ikea_LED1836G9-E27" }],
  // This generic ID occurs on several plugs with different hardware.
  ["tuya/TS011F", { blakadder: null, zigbee2mqtt: null }],
]);

function compatibleSocket(socket, description = "") {
  if (!socket) return true;
  const sockets = Array.isArray(socket) ? socket : [socket];
  const labelled = description
    .toUpperCase()
    .replaceAll("E26/27", "E26/E27")
    .match(/\b(?:E12|E14|E17|E26|E27|GU10|GU5\.3|B22|G9)\b/gu);
  return !labelled || labelled.some((value) => sockets.includes(value));
}

export function parseZigbee2Mqtt(markdown, sitemap) {
  // The generated README includes separate rows for white labels, e.g. E2206 → E22xx.
  const data = markdown.match(/window\.ZIGBEE2MQTT_SUPPORTED_DEVICES\s*=\s*(\[.*?\]);/su);
  if (!data) throw new Error("Missing Zigbee2MQTT device list");
  const pages = new Set(
    Array.from(
      sitemap.matchAll(/<loc>https:\/\/www\.zigbee2mqtt\.io\/devices\/([\w.-]+)\.html<\/loc>/gu),
      (m) => m[1],
    ),
  );
  const entries = [];
  for (const { vendor, model, link, description } of JSON.parse(data[1])) {
    const slug = link.match(/^\.\.\/devices\/([\w.-]+)\.html$/u)?.[1];
    if (!pages.has(slug)) continue;
    for (const id of model.split("/")) {
      entries.push({ vendor, model: id.trim(), slug, description });
    }
  }
  return entries;
}

export function parseBlakadder(html) {
  const entries = [];
  const rows =
    /<a class="menu" href="\/([\w.-]+)\.html">([^<]+)<\/a><\/b><\/td>\s*<\/tr>\s*<tr>\s*<td class="model">([^<]+)<\/td>/gu;
  for (const [, slug, description, model] of html.matchAll(rows)) {
    // Check the displayed model against the filename too. Some adjacent rows repeat an ID.
    const suffix = "_" + model.replaceAll(" ", "_");
    const start = slug.toLowerCase().lastIndexOf(suffix.toLowerCase());
    if (start < 1) continue;
    const variant = slug.slice(start + suffix.length);
    if (variant && !/^[-_]E\d+$/u.test(variant)) continue;
    entries.push({
      vendor: slug.slice(0, start).replaceAll("_", " "),
      model,
      slug,
      description: variant.slice(1) || description,
    });
  }
  return entries;
}

const key = (vendor, model) => (vendor + "/" + model).toLowerCase();

export function matchDevices(library, entries, provider) {
  const candidates = new Map();
  for (const { vendor, model, slug, description } of entries) {
    const id = key(vendor, model);
    if (!candidates.has(id)) candidates.set(id, []);
    candidates.get(id).push({ slug, description });
  }
  const matches = new Map();
  for (const { dir_name: brand, models } of library.manufacturers) {
    const vendor = vendors.get(brand) ?? brand;
    for (const model of models) {
      if (!model.device_specs?.connectivity?.includes("zigbee")) continue;
      const profile = brand + "/" + model.id;
      const devices = candidates.get(key(vendor, model.id)) ?? [];
      const options = new Set(
        devices
          .filter((device) => compatibleSocket(model.device_specs.socket, device.description))
          .map((device) => device.slug),
      );
      const override = overrides.get(profile)?.[provider];
      if (override === null) continue;
      if (override) {
        if (!options.has(override)) throw new Error("Invalid resource override for " + profile);
        matches.set(profile, override);
      } else if (options.size === 1) {
        matches.set(profile, [...options][0]);
      }
    }
  }
  if (!matches.size) throw new Error("No matching profiles for " + provider);
  return Object.fromEntries([...matches].sort(([a], [b]) => a.localeCompare(b, "en")));
}

async function download(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error(url + " returned HTTP " + response.status);
  return response.text();
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [library, markdown, sitemap, html] = await Promise.all([
    download(DEFAULT_LIBRARY_API_URL).then(JSON.parse),
    download(zigbeeCatalogue),
    download("https://www.zigbee2mqtt.io/sitemap.xml"),
    download(blakadderCatalogue),
  ]);
  const resources = {
    zigbee2mqtt: matchDevices(library, parseZigbee2Mqtt(markdown, sitemap), "zigbee2mqtt"),
    blakadder: matchDevices(library, parseBlakadder(html), "blakadder"),
  };
  if (process.argv.includes("--check")) {
    const current = JSON.parse(await readFile(output, "utf8"));
    for (const [provider, links] of Object.entries(current)) {
      for (const [profile, slug] of Object.entries(links)) {
        if (resources[provider][profile] !== slug) {
          console.error("Review", provider, profile, slug);
          process.exitCode = 1;
        }
      }
    }
  } else {
    await writeFile(output, JSON.stringify(resources, null, 2) + "\n");
  }
  for (const [provider, links] of Object.entries(resources))
    console.log(provider, Object.keys(links).length);
}
