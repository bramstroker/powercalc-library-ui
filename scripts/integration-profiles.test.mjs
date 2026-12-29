import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { generateSitemap } from "./generate-sitemap.mjs";
import { collectIntegrationProfiles } from "./integration-profiles.mjs";

const zigbee = (id) => ({ id, device_specs: { connectivity: ["zigbee"] } });
const library = {
  manufacturers: [
    { dir_name: "ikea", models: [zigbee("LED1836G9"), zigbee("E2206")] },
    { dir_name: "innr", models: [zigbee("RB 285 C")] },
    { dir_name: "other", models: [zigbee("A"), zigbee("B"), { id: "C" }] },
  ],
};

test("omits shared pages, Zigbee2MQTT aliases, removed profiles and non-Zigbee devices", () => {
  const links = {
    zigbee2mqtt: {
      "ikea/E2206": "E22xx",
      "other/A": "A",
      "other/B": "A",
      "other/C": "C",
      "other/removed": "removed",
    },
    blakadder: { "other/A": "Other_A", "other/B": "Other_A", "ikea/E2206": "Ikea_E2206" },
  };
  assert.deepEqual(collectIntegrationProfiles(library, links, "https://example.com/"), {
    zigbee2mqtt: {},
    blakadder: { Ikea_E2206: "https://example.com/profiles/ikea/e2206" },
  });
});

test("publishes original model IDs and socket-specific Blakadder pages alongside the sitemap", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "powercalc-integrations-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  await generateSitemap({
    apiUrl: "data:application/json," + encodeURIComponent(JSON.stringify(library)),
    siteUrl: "https://example.com/",
    outputPath: join(directory, "sitemap.xml"),
    redirectsOutputPath: join(directory, "redirects.conf"),
  });
  const readProfiles = async (name) =>
    JSON.parse(await readFile(join(directory, "integrations", name + ".json"), "utf8"));
  const zigbee2mqtt = await readProfiles("zigbee2mqtt");
  const blakadder = await readProfiles("blakadder");
  assert.equal(zigbee2mqtt["RB 285 C"], "https://example.com/profiles/innr/rb-285-c");
  assert.equal(blakadder["Ikea_LED1836G9-E27"], "https://example.com/profiles/ikea/led1836g9");
});
