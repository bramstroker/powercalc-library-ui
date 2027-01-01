import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import {
  authorPath,
  deviceTypePath,
  manufacturerPath,
  profilePath,
} from "../src/utils/urlSlugs.mjs";
import { comparisons } from "../src/config/comparisons.mjs";
import { studies } from "../src/config/research.mjs";
import { SENSOR_DIMENSIONS } from "../src/config/sensorDimensions.mjs";
import { writeIntegrationProfiles } from "./integration-profiles.mjs";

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

// homeassistant-powercalc e47f7274c moved these profiles between manufacturers.
// The API's legacy_ids only cover renames within a manufacturer.
const movedTuyaProfiles = [
  ["ANTELA-9W-RGB+CCT", "antela", "ANTELA-9W-RGB+CCT"],
  ["CK-BL702-AL-01", "ewelink", "EZ-E14"],
  ["FLSP10A", "forever light", "FLSP10A"],
  ["8jz6rasdn7xct1oq", "hifree", "T21"],
  ["KAGS14RGBCTW", "kobi", "KAGS14RGBCTW"],
  ["CS3S", "lsc", "3004154"],
  ["SUNCO-5W_I2C_RGBCW", "sunco", "G25_S-5W-27K_5K-1PK"],
  ["SYS-C24W-CW", "sylstar", "SL-CL-24"],
  ["SL20", "treatlife", "SL20"],
];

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

  for (const [oldId, manufacturer, model] of movedTuyaProfiles) {
    const target = profilePath(manufacturer, model);
    const source = profilePath("tuya", oldId);
    if (!canonicalProfiles.has(target) || canonicalProfiles.has(source)) continue;
    add(source, target);
    add(`/profiles/tuya/${oldId}`, target);
    // Both '+' and its space-decoded form occur in indexed Antela URLs.
    if (oldId.includes("+")) add(`/profiles/tuya/${oldId.replaceAll("+", " ")}`, target);
  }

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
  for (const study of Object.values(studies)) {
    add("/research", study.modified);
    add(study.path, study.modified);
  }
  for (const group of Object.keys(comparisons)) add(`/compare/${group}`, libraryModified);

  for (const path of [
    "/about",
    "/developers",
    "/contribute",
    "/measurement-quality",
    "/statistics",
    "/statistics/growth",
    "/statistics/activity",
    "/statistics/coverage",
    "/statistics/contributions",
    "/statistics/top-measure-devices",
    "/analytics",
    "/analytics/sensor-dimensions",
    "/analytics/group-sizes",
    "/analytics/discovery",
    "/analytics/sensor-health",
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

// Include the noindex component reference in both static builds and content refreshes.
export const collectDocumentPaths = (library) => [
  ...collectSitemapEntries(library).map(({ path }) => decodeURI(path)),
  "/style-guide",
  "/statistics/top-device-types",
  "/statistics/weekly-contributions",
  "/statistics/top-contributors",
  "/statistics/top-manufacturers",
  "/statistics/review-34008375ce2a4689",
  "/compare/custom",
  "/whats-new/rss.xml",
];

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

export const fetchLibrary = async (apiUrl = DEFAULT_LIBRARY_API_URL) => {
  const response = await fetch(apiUrl, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`Unable to load the library: HTTP ${response.status}`);
  return response.json();
};

export const generateSitemap = async ({
  apiUrl,
  library: snapshot,
  siteUrl = DEFAULT_SITE_URL,
  outputPath = resolve("build/client/sitemap.xml"),
  redirectsOutputPath = resolve("build/nginx-redirects.conf"),
} = {}) => {
  const library = snapshot ?? (await fetchLibrary(apiUrl));
  const entries = collectSitemapEntries(library);
  const redirects = collectLegacyRedirects(library);
  if (entries.length === 0) throw new Error("Unable to generate sitemap: library is empty");

  await mkdir(dirname(outputPath), { recursive: true });
  await Promise.all([
    writeFile(outputPath, renderSitemap(entries, siteUrl), "utf8"),
    writeIntegrationProfiles(library, siteUrl, resolve(dirname(outputPath), "integrations")),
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
