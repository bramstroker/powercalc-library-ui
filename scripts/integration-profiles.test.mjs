import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import matterResources from "../src/config/matterResources.json" with { type: "json" };

import { generateSitemap } from "./generate-sitemap.mjs";
import { collectIntegrationProfiles } from "./integration-profiles.mjs";

const zigbee = (id) => ({ id, device_specs: { connectivity: ["zigbee"] } });
const matter = (id) => ({ id, device_specs: { connectivity: ["matter"] } });
const library = {
  manufacturers: [
    { dir_name: "ikea", models: [zigbee("LED1836G9"), zigbee("E2206"), matter("LED2404G6")] },
    { dir_name: "innr", models: [zigbee("RB 285 C")] },
    { dir_name: "other", models: [zigbee("A"), zigbee("B"), { id: "C" }] },
  ],
};

test("omits shared pages, Zigbee2MQTT aliases, removed profiles and non-Zigbee devices", () => {
  const links = {
    matter: {},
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
    matter: {},
    zigbee2mqtt: {},
    blakadder: { Ikea_E2206: "https://example.com/profiles/ikea/e2206" },
  });
});

test("reviewed Matter links use valid numeric identifiers and product paths", () => {
  const pairs = new Set();
  for (const [profile, { vid, pid, csa, matterAlpha }] of Object.entries(matterResources)) {
    assert.ok(Number.isInteger(vid) && vid > 0 && vid <= 0xffff, profile);
    assert.ok(Number.isInteger(pid) && pid >= 0 && pid <= 0xffff, profile);
    assert.match(csa, /^[a-z0-9_-]+$/u, profile);
    assert.match(matterAlpha, /^[a-z0-9-]+\/[a-z0-9-]+-p[0-9]+$/iu, profile);
    const pair = `${vid}:${pid}`;
    assert.ok(!pairs.has(pair), "Duplicate Matter device " + pair);
    pairs.add(pair);
  }
});

test("scopes Matter product IDs to the vendor and omits shared, stale and non-Matter matches", () => {
  const devices = {
    manufacturers: [
      { dir_name: "one", models: [matter("A"), matter("B"), matter("C"), zigbee("D")] },
      { dir_name: "two", models: [matter("A")] },
    ],
  };
  const links = {
    zigbee2mqtt: { "one/A": "A" },
    blakadder: {},
    matter: {
      "one/A": { vid: 1, pid: 7 },
      "one/B": { vid: 1, pid: 8 },
      "one/C": { vid: 1, pid: 8 },
      "one/D": { vid: 1, pid: 9 },
      "one/removed": { vid: 1, pid: 10 },
      "two/A": { vid: 2, pid: 7 },
    },
  };
  assert.deepEqual(collectIntegrationProfiles(devices, links, "https://example.com/"), {
    zigbee2mqtt: {},
    blakadder: {},
    matter: {
      "1:7": "https://example.com/profiles/one/a",
      "2:7": "https://example.com/profiles/two/a",
    },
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
  assert.deepEqual(await readProfiles("matter"), {
    "4476:36868": "https://example.com/profiles/ikea/led2404g6",
  });
  assert.equal(zigbee2mqtt["RB 285 C"], "https://example.com/profiles/innr/rb-285-c");
  assert.equal(blakadder["Ikea_LED1836G9-E27"], "https://example.com/profiles/ikea/led1836g9");
});
