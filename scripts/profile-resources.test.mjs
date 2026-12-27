import assert from "node:assert/strict";
import test from "node:test";

import { matchDevices, parseBlakadder, parseZigbee2Mqtt } from "./profile-resources.mjs";

const model = (id, connectivity = ["zigbee"]) => ({ id, device_specs: { connectivity } });
const library = {
  manufacturers: [
    {
      dir_name: "ikea",
      models: [
        model("E2206"),
        model("LED1836G9"),
        model("E1603"),
        model("E2491", ["thread"]),
        { id: "E0001" },
      ],
    },
    { dir_name: "signify", models: [model("LCA001")] },
    { dir_name: "other", models: [model("E2206")] },
  ],
};

test("uses the real device path for white labels and checks it against the sitemap", () => {
  const markdown =
    "window.ZIGBEE2MQTT_SUPPORTED_DEVICES = " +
    JSON.stringify([
      { vendor: "IKEA", model: "E2206", link: "../devices/E22xx.html", isWhiteLabel: true },
      { vendor: "IKEA", model: "E1603", link: "../devices/gone.html" },
      { vendor: "IKEA", model: "E2491", link: "../devices/E22xx.html" },
      { vendor: "IKEA", model: "E0001", link: "../devices/E22xx.html" },
      { vendor: "other", model: "E2206", link: "https://other.example/devices/E22xx.html" },
      { vendor: "Philips", model: "LCA000/LCA001", link: "../devices/Hue.html" },
    ]) +
    ";";
  const sitemap =
    "<loc>https://www.zigbee2mqtt.io/devices/E22xx.html</loc><loc>https://www.zigbee2mqtt.io/devices/Hue.html</loc>";
  const entries = parseZigbee2Mqtt(markdown, sitemap);
  assert.deepEqual(matchDevices(library, entries, "zigbee2mqtt"), {
    "ikea/E2206": "E22xx",
    "signify/LCA001": "Hue",
  });
});

test("rejects ambiguous matches and mismatched filenames, keeping verified socket overrides", () => {
  const row = (slug, id) => `<a class="menu" href="/${slug}.html">IKEA</a></b></td></tr>
  <tr><td class="model">${id}</td>`;
  const entries = parseBlakadder(
    [
      row("Ikea_LED1836G9-E26", "LED1836G9"),
      row("Ikea_LED1836G9-E27", "LED1836G9"),
      row("Ikea_E2206-E14", "E2206"),
      row("Ikea_E2206-E27", "E2206"),
      row("Ikea_E1604", "E1603"),
      row("../Ikea_E1603", "E1603"),
    ].join(""),
  );
  assert.deepEqual(matchDevices(library, entries, "blakadder"), {
    "ikea/LED1836G9": "Ikea_LED1836G9-E27",
  });
  assert.throws(
    () => matchDevices(library, entries.slice(2), "blakadder"),
    /Invalid resource override/,
  );
});

test("fails closed when the provider format changes", () => {
  assert.throws(() => parseZigbee2Mqtt("no catalogue", ""), /Missing Zigbee2MQTT/);
  assert.throws(() => matchDevices(library, [], "zigbee2mqtt"), /No matching profiles/);
});

test("uses fitting information to distinguish otherwise identical model numbers", () => {
  const bulbs = {
    manufacturers: [
      {
        dir_name: "ikea",
        models: [
          { id: "A", device_specs: { connectivity: ["zigbee"], socket: "E27" } },
          { id: "B", device_specs: { connectivity: ["zigbee"], socket: ["E14", "E17"] } },
          { id: "C", device_specs: { connectivity: ["zigbee"], socket: "E27" } },
        ],
      },
    ],
  };
  const devices = [
    { vendor: "IKEA", model: "A", slug: "A-US", description: "E26" },
    { vendor: "IKEA", model: "A", slug: "A-EU", description: "E27" },
    { vendor: "IKEA", model: "B", slug: "B-US", description: "E12" },
    { vendor: "IKEA", model: "C", slug: "C", description: "Bulb E26/27" },
  ];
  assert.deepEqual(matchDevices(bulbs, devices, "zigbee2mqtt"), {
    "ikea/A": "A-EU",
    "ikea/C": "C",
  });
});
