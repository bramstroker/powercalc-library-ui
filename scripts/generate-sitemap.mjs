import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import {
  authorPath,
  deviceTypePath,
  manufacturerPath,
  profilePath,
} from "../src/utils/urlSlugs.mjs";
import { BULB_STUDY_PATH, comparisons, STUDY_PATH } from "../src/config/comparisons.mjs";
import resources from "../src/config/profileResources.json" with { type: "json" };
import { SENSOR_DIMENSIONS } from "../src/config/sensorDimensions.mjs";

export const DEFAULT_LIBRARY_API_URL = "https://api.powercalc.nl/library/full";
const DEFAULT_SITE_URL = "https://library.powercalc.nl";

const escapeXml = (value) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");

const validLastModified = (value) => {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.valueOf()) ? undefined : date.toISOString().slice(0, 10);
};

const newestDate = (dates) => dates.filter(Boolean).sort().at(-1);

const escapeNginxString = (value) =>
  String(value).replaceAll("\\", "\\\\").replaceAll("$", "\\$").replaceAll('"', '\\"');

export const collectLegacyRedirects = (library) => {
  const redirects = new Map();
  const canonicalProfiles = new Set(
    (library.manufacturers ?? []).flatMap((manufacturer) =>
      (manufacturer.models ?? []).map((model) =>
        decodeURI(profilePath(manufacturer.dir_name, model.id)).toLowerCase(),
      ),
    ),
  );

  const add = (legacyPath, canonicalPath) => {
    if (legacyPath !== decodeURI(canonicalPath)) redirects.set(legacyPath, canonicalPath);
  };

  for (const manufacturer of library.manufacturers ?? []) {
    const canonicalManufacturerPath = manufacturerPath(manufacturer.dir_name);
    add(`/manufacturer/${manufacturer.dir_name}`, canonicalManufacturerPath);
    add(`/manufacturers/${manufacturer.dir_name}`, canonicalManufacturerPath);

    for (const model of manufacturer.models ?? []) {
      add(
        `/profiles/${manufacturer.dir_name}/${model.id}`,
        profilePath(manufacturer.dir_name, model.id),
      );

      for (const legacyId of model.legacy_ids ?? []) {
        const target = profilePath(manufacturer.dir_name, model.id);
        for (const source of [
          `/profiles/${manufacturer.dir_name}/${legacyId}`,
          decodeURI(profilePath(manufacturer.dir_name, legacyId)),
        ]) {
          // An old ID must never steal another profile's current URL.
          if (!canonicalProfiles.has(source.toLowerCase())) add(source, target);
        }
      }

      for (const author of model.authors ?? []) {
        if (!author.github) continue;
        const canonicalPath = authorPath(author.github);
        add(`/author/${author.github}`, canonicalPath);
        add(`/contributors/${author.github}`, canonicalPath);
      }
    }
  }

  return [...redirects]
    .map(([from, to]) => ({ from, to }))
    .sort((a, b) => a.from.localeCompare(b.from));
};

export const renderNginxRedirectMap = (redirects) => {
  // Nginx string keys are case-insensitive, including raw IDs and their slug variants.
  const keys = new Map();
  for (const { from, to } of redirects) {
    for (const variant of [from, `${from}/`, `${from}/index.html`]) {
      const key = variant.toLowerCase();
      if (keys.has(key) && keys.get(key).to !== to)
        throw new Error(`Conflicting legacy redirects for ${variant}`);
      keys.set(key, { from: variant, to });
    }
  }
  const mappings = [...keys.values()].map(
    ({ from, to }) => `    "${escapeNginxString(from)}" "${escapeNginxString(to)}";`,
  );

  return [
    "# Generated from the library API. Do not edit by hand.",
    // Nginx's default 64-byte bucket cannot hold the longest legacy profile URL plus map overhead.
    "map_hash_bucket_size 256;",
    // Both slash variants are emitted, so the complete library exceeds Nginx's default map size.
    "map_hash_max_size 8192;",
    "map $uri $powercalc_legacy_redirect_candidate {",
    '    default "";',
    ...mappings,
    "}",
    "",
    // Nginx string map keys are case-insensitive. Filter an exact, case-sensitive equality so a
    // lowercase canonical URL does not inherit the mapping for its uppercase legacy equivalent.
    'map "$uri|$powercalc_legacy_redirect_candidate" $powercalc_legacy_redirect {',
    "    default $powercalc_legacy_redirect_candidate;",
    '    "~^(.+)\\|\\1$" "";',
    "}",
    "",
  ].join("\n");
};

export const collectSitemapEntries = (library) => {
  const entries = new Map();
  const authorDates = new Map();
  const deviceTypeDates = new Map();
  const allDates = [];

  const add = (path, lastModified) => {
    const existing = entries.get(path);
    entries.set(path, newestDate([existing, validLastModified(lastModified)]));
  };

  for (const manufacturer of library.manufacturers ?? []) {
    const manufacturerDates = [];

    for (const model of manufacturer.models ?? []) {
      const modified = validLastModified(model.updated_at);
      if (modified) {
        manufacturerDates.push(modified);
        allDates.push(modified);
      }

      add(profilePath(manufacturer.dir_name, model.id), modified);

      if (model.device_type) {
        const path = deviceTypePath(model.device_type);
        deviceTypeDates.set(path, newestDate([deviceTypeDates.get(path), modified]));
      }

      for (const author of model.authors ?? []) {
        if (!author.github) continue;
        const path = authorPath(author.github);
        authorDates.set(path, newestDate([authorDates.get(path), modified]));
      }
    }

    add(manufacturerPath(manufacturer.dir_name), newestDate(manufacturerDates));
  }

  for (const [path, modified] of authorDates) add(path, modified);
  for (const [path, modified] of deviceTypeDates) add(path, modified);

  const libraryModified = newestDate(allDates);
  add("/", libraryModified);
  add("/manufacturers", libraryModified);
  add("/contributors", libraryModified);
  add("/device-types", libraryModified);
  add("/whats-new", libraryModified);
  add("/compare");
  add(STUDY_PATH);
  add(BULB_STUDY_PATH);
  for (const group of Object.keys(comparisons)) add(`/compare/${group}`, libraryModified);

  for (const path of [
    "/about",
    "/contribute",
    "/measurement-quality",
    "/statistics",
    "/statistics/top-measure-devices",
    "/statistics/top-contributors",
    "/statistics/top-manufacturers",
    "/statistics/top-device-types",
    "/statistics/weekly-contributions",
    "/analytics",
    "/analytics/sensor-dimensions",
    "/analytics/installations",
    "/analytics/profiles",
    "/analytics/time-series",
  ]) {
    add(path);
  }

  for (const dimension of Object.keys(SENSOR_DIMENSIONS)) {
    add(`/analytics/sensor-dimensions/${dimension}`);
  }

  return [...entries]
    .map(([path, lastModified]) => ({ path, lastModified }))
    .sort((a, b) => a.path.localeCompare(b.path));
};

export const renderSitemap = (entries, siteUrl = DEFAULT_SITE_URL) => {
  const baseUrl = siteUrl.replace(/\/+$/, "");
  const urls = entries.map(({ path, lastModified }) => {
    const lastmod = lastModified ? `\n    <lastmod>${escapeXml(lastModified)}</lastmod>` : "";
    return `  <url>\n    <loc>${escapeXml(`${baseUrl}${path}`)}</loc>${lastmod}\n  </url>`;
  });

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    "</urlset>",
    "",
  ].join("\n");
};

export const collectZigbee2MqttProfiles = (library, links, siteUrl = DEFAULT_SITE_URL) => {
  // A shared page or a white-label alias is useful in the viewer, but the reverse
  // link would attribute one variant's measurements to the entire device family.
  const pages = Object.groupBy(Object.values(links), (slug) => slug);
  const profiles = [];
  for (const { dir_name: brand, models } of library.manufacturers) {
    for (const { id, device_specs } of models) {
      const slug = links[`${brand}/${id}`];
      if (!slug || pages[slug].length !== 1 || !device_specs?.connectivity?.includes("zigbee"))
        continue;
      // Match docgen's normalizeModel for the filename, but export the original model ID.
      if (slug !== id.replace(/[/| :]/gu, "_")) continue;
      profiles.push([id, new URL(profilePath(brand, id), siteUrl).href]);
    }
  }
  return Object.fromEntries(profiles.sort(([a], [b]) => a.localeCompare(b, "en")));
};

export const generateSitemap = async ({
  apiUrl = DEFAULT_LIBRARY_API_URL,
  siteUrl = DEFAULT_SITE_URL,
  outputPath = resolve("build/client/sitemap.xml"),
  redirectsOutputPath = resolve("build/nginx-redirects.conf"),
} = {}) => {
  const response = await fetch(apiUrl, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) {
    throw new Error(`Unable to generate sitemap: ${apiUrl} returned HTTP ${response.status}`);
  }

  const library = await response.json();
  const entries = collectSitemapEntries(library);
  const redirects = collectLegacyRedirects(library);
  const profiles = collectZigbee2MqttProfiles(library, resources.zigbee2mqtt, siteUrl);
  if (entries.length === 0) throw new Error("Unable to generate sitemap: library is empty");

  await mkdir(dirname(outputPath), { recursive: true });
  await Promise.all([
    writeFile(outputPath, renderSitemap(entries, siteUrl), "utf8"),
    writeFile(
      resolve(dirname(outputPath), "zigbee2mqtt.json"),
      JSON.stringify(profiles, null, 2) + "\n",
    ),
    writeFile(resolve(dirname(outputPath), ".redirects.json"), JSON.stringify(redirects), "utf8"),
    mkdir(dirname(redirectsOutputPath), { recursive: true }).then(() =>
      writeFile(redirectsOutputPath, renderNginxRedirectMap(redirects), "utf8"),
    ),
  ]);
  return entries.length;
};

const isMainModule = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMainModule) {
  const count = await generateSitemap({
    apiUrl: process.env.LIBRARY_API_URL,
    siteUrl: process.env.SITE_URL,
    outputPath: process.env.SITEMAP_OUTPUT,
    redirectsOutputPath: process.env.NGINX_REDIRECTS_OUTPUT,
  });
  console.log(`Generated sitemap.xml with ${count} URLs`);
}
