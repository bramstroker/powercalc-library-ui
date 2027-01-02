import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

import matter from "../src/config/matterResources.json" with { type: "json" };
import resources from "../src/config/profileResources.json" with { type: "json" };
import { profilePath } from "../src/utils/urlSlugs.mjs";

export function collectIntegrationProfiles(library, links, siteUrl) {
  const profiles = new Map();
  for (const { dir_name: brand, models } of library.manufacturers) {
    for (const { id, device_specs } of models) {
      const connectivity = device_specs?.connectivity ?? [];
      if (!connectivity.includes("zigbee") && !connectivity.includes("matter")) continue;
      profiles.set(`${brand}/${id}`, {
        id,
        connectivity,
        url: new URL(profilePath(brand, id), siteUrl).href,
      });
    }
  }

  function reverseLinks(protocol, pages, getKey) {
    const entries = [];
    // A shared page cannot point back to a single variant's measurements.
    const byPage = Object.groupBy(Object.keys(pages), (profile) => pages[profile]);
    for (const [slug, matches] of Object.entries(byPage)) {
      if (matches.length !== 1) continue;
      const profile = profiles.get(matches[0]);
      if (!profile?.connectivity.includes(protocol)) continue;
      const key = getKey(slug, profile.id);
      if (key) entries.push([key, profile.url]);
    }
    return Object.fromEntries(entries.sort(([a], [b]) => a.localeCompare(b, "en")));
  }

  const matterIds = Object.fromEntries(
    Object.entries(links.matter).map(([profile, { vid, pid }]) => [profile, `${vid}:${pid}`]),
  );
  return {
    // Match docgen's normalizeModel for the filename, but export the original model ID.
    // White-label aliases point to a different device and must not be reversed.
    zigbee2mqtt: reverseLinks("zigbee", links.zigbee2mqtt, (slug, id) =>
      slug === id.replace(/[/| :]/gu, "_") ? id : null,
    ),
    // Blakadder page names preserve the vendor and any socket-specific suffix.
    blakadder: reverseLinks("zigbee", links.blakadder, (slug) => slug),
    matter: reverseLinks("matter", matterIds, (pair) => pair),
  };
}

export async function writeIntegrationProfiles(library, siteUrl, directory) {
  const integrations = collectIntegrationProfiles(library, { ...resources, matter }, siteUrl);
  await mkdir(directory, { recursive: true });
  for (const [name, profiles] of Object.entries(integrations)) {
    await writeFile(join(directory, name + ".json"), JSON.stringify(profiles, null, 2) + "\n");
  }
}
