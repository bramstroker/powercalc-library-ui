import { describe, expect, it } from "vitest";

import { API_ENDPOINTS } from "../config/api";
import { SITE_URL } from "../config/site";
import {
  DATA_CATALOG_ID,
  DATASET_LICENSE_URL,
  LIBRARY_DATASET_ID,
  POWERCALC_PUBLISHER,
} from "../seo/dataset";
import type { PowerProfile } from "../types/PowerProfile";

import { meta, profileStructuredData } from "./profile";

const profile = {
  manufacturer: { dirName: "signify", fullName: "Signify", aliases: [] },
  modelId: "LCA001",
  name: "Hue White and Color Ambiance A60",
  deviceType: "light",
  calculationStrategy: "lut",
  measureMethod: "manual",
  measureDevice: "Shelly Plug S",
  authors: [],
  createdAt: new Date("2025-01-02T00:00:00Z"),
  updatedAt: new Date("2025-02-03T00:00:00Z"),
  standbyPower: 0.4,
  maxPower: 9,
} as unknown as PowerProfile;

describe("profile titles", () => {
  it.each([
    ["Sonos", "One", "one", "Sonos One"],
    ["AVM", "FRITZ!Box 5690 Pro", "FRITZ!Box 5690 Pro", "AVM FRITZ!Box 5690 Pro"],
    ["Signify", "Hue Lucca", "915005561201", "Philips Hue Lucca (915005561201)"],
    ["Signify", "Philips Hue Light", "123", "Philips Hue Light (123)"],
    ["Signify", "LivingColors Iris", "456", "Signify LivingColors Iris (456)"],
  ])("labels %s %s without repeating the model", (brand, name, modelId, label) => {
    const manufacturer = { fullName: brand, dirName: brand.toLowerCase(), aliases: [] };
    const metadata = meta({
      loaderData: { profile: { ...profile, manufacturer, modelId, name } },
    } as never);
    const title = `${label} power consumption · Powercalc`;
    expect(metadata).toContainEqual({ title });
    expect(metadata).toContainEqual({ property: "og:title", content: title });
  });
});

describe("profileStructuredData", () => {
  it("emits one complete downloadable Dataset and references its parent by URL", () => {
    const graph = profileStructuredData(profile);
    const datasets = graph.filter((item) => item["@type"] === "Dataset");
    const dataset = datasets[0];
    const profileUrl = `${SITE_URL}/profiles/signify/lca001`;

    expect(datasets).toHaveLength(1);
    expect(dataset).toMatchObject({
      name: "Signify LCA001 power profile",
      url: profileUrl,
      identifier: [profileUrl, "signify/LCA001"],
      creator: POWERCALC_PUBLISHER,
      publisher: POWERCALC_PUBLISHER,
      license: DATASET_LICENSE_URL,
      isAccessibleForFree: true,
      includedInDataCatalog: DATA_CATALOG_ID,
      isPartOf: LIBRARY_DATASET_ID,
      about: {
        "@type": "Thing",
        name: "Signify Hue White and Color Ambiance A60",
        identifier: "LCA001",
        additionalType: "Light",
      },
      distribution: {
        "@type": "DataDownload",
        encodingFormat: "application/json",
        contentUrl: `${API_ENDPOINTS.PROFILE}/signify/LCA001`,
      },
    });
    expect(String(dataset.description).length).toBeGreaterThanOrEqual(50);
    expect(JSON.stringify(graph)).not.toContain('"@type":"Product"');
  });
});

it("reports operating modes and total spotlight readings without inventing a maximum", () => {
  const [, dataset] = profileStructuredData({
    ...profile,
    standbyPower: null,
    maxPower: null,
    powerModes: {
      description: "Excludes motor power",
      states: { Day: 1.69 },
      spotlight: { Day: [2.01, 2.19, 2.58, 2.87, 3.4] },
    },
  });
  expect(dataset.description).toContain("day 1.69 W");
  expect(dataset.variableMeasured).toHaveLength(6);
  expect(dataset.variableMeasured).toContainEqual({
    "@type": "PropertyValue",
    name: "Day · spotlight level 5 (total power)",
    value: 3.4,
    unitText: "W",
  });
  expect(JSON.stringify(dataset.variableMeasured)).not.toContain("Maximum");
});
