import { describe, expect, it } from "vitest";

import { API_BASE_URL, API_ENDPOINTS } from "../config/api";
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

describe("Device API discovery", () => {
  it("uses the original manufacturer directory and model ID independently of the page slug", () => {
    const device = {
      ...profile,
      manufacturer: { ...profile.manufacturer, dirName: "My Brand", fullName: "Other name" },
      modelId: "A&B + 2#",
      linkedProfile: "other/model",
      subProfileCount: 2,
    };
    const href = API_BASE_URL + "/devices/My%20Brand/A%26B%20%2B%202%23";
    const descriptors = meta({ loaderData: { profile: device } } as never);
    expect(descriptors).toContainEqual(
      expect.objectContaining({
        tagName: "link",
        rel: "alternate",
        type: "application/json",
        href,
      }),
    );
    expect(profileStructuredData(device)[1].distribution).toContainEqual(
      expect.objectContaining({ contentUrl: href }),
    );
  });

  it("does not advertise a device for a missing profile", () => {
    const descriptors = meta({ location: { pathname: "/profiles/unknown/missing" } } as never);
    expect(descriptors).not.toContainEqual(expect.objectContaining({ rel: "alternate" }));
  });
});

describe("profileStructuredData", () => {
  it("distinguishes an estimated daily average from measured power values", () => {
    const [, dataset] = profileStructuredData({
      ...profile,
      typicalPower: 2.345,
      typicalPowerDescription: "12 hours in each mode.",
    });
    expect(dataset.description).toContain("estimated 24-hour average power of 2.345 W");
    expect(dataset.variableMeasured).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: "Typical power (estimated 24-hour average)",
          value: 2.345,
          description: "12 hours in each mode.",
          unitText: "W",
        }),
        expect.objectContaining({ name: "Standby power", value: 0.4 }),
        expect.objectContaining({ name: "Maximum power", value: 9 }),
      ]),
    );
  });

  it("does not treat a measurement update as a separate dataset", () => {
    const [, dataset] = profileStructuredData({
      ...profile,
      measurementUpdatedAt: new Date("2025-01-21T18:00:00Z"),
    });

    expect(dataset.hasPart).toBeUndefined();
    expect(dataset.dateModified).toBe("2025-02-03T00:00:00.000Z");
  });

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
      distribution: [
        {
          "@type": "DataDownload",
          encodingFormat: "application/json",
          contentUrl: `${API_ENDPOINTS.PROFILE}/signify/LCA001`,
        },
        {
          "@type": "DataDownload",
          encodingFormat: "application/json",
          contentUrl: `${API_BASE_URL}/devices/signify/LCA001`,
        },
      ],
    });
    expect(String(dataset.description).length).toBeGreaterThanOrEqual(50);
    expect(JSON.stringify(graph)).not.toContain('"@type":"Product"');
  });
});

it("keeps GTINs, aliases and source measurements associated with the right entity", () => {
  const [, dataset] = profileStructuredData(
    {
      ...profile,
      gtin: ["0123456789012", "0123456789012"],
      aliases: ["LCA001", "0123456789012", "Hue A60"],
      legacyIds: ["Hue A60", "Old ID"],
      linkedProfile: "signify/LCA006",
    },
    [
      { name: "GitHub", href: "https://github.com/example/library", description: "Source" },
      {
        name: "Zigbee2MQTT",
        href: "https://www.zigbee2mqtt.io/devices/example.html",
        description: "Pairing",
      },
    ],
  );
  expect(dataset).toMatchObject({
    about: {
      identifier: [
        "LCA001",
        { "@type": "PropertyValue", propertyID: "GTIN", value: "0123456789012" },
      ],
      alternateName: ["Philips Hue White and Color Ambiance A60", "Hue A60", "Old ID"],
      subjectOf: [
        {
          "@type": "WebPage",
          name: "Zigbee2MQTT",
          url: "https://www.zigbee2mqtt.io/devices/example.html",
        },
      ],
    },
    isBasedOn: ["https://github.com/example/library", SITE_URL + "/profiles/signify/lca006"],
    measurementTechnique: ["manual", "Power meter: Shelly Plug S"],
  });
  expect(dataset.variableMeasured).toContainEqual(
    expect.objectContaining({
      propertyID: "standby_power",
      measurementTechnique: "Reused measurement",
    }),
  );
});

it("preserves zero estimates and separates measured, nominal and rated values", () => {
  const [, dataset] = profileStructuredData({
    ...profile,
    standbyPower: 0,
    standbyPowerEstimated: true,
    deviceSpecs: { ratedPower: 10 },
    mainsVoltage: 230,
    voltageRange: { min: 224.2, max: 229.3 },
  });
  expect(dataset.variableMeasured).toMatchObject([
    { propertyID: "standby_power", value: 0, unitCode: "WTT", measurementTechnique: "Estimate" },
    { propertyID: "max_power", value: 9, measurementTechnique: "Manual measurement" },
    {
      propertyID: "device_specs.rated_power",
      value: 10,
      measurementTechnique: "Manufacturer specification",
    },
    { propertyID: "mains_voltage", value: 230, unitCode: "VLT" },
    { propertyID: "voltage_range", minValue: 224.2, maxValue: 229.3, unitText: "V" },
  ]);
  expect(dataset.hasPart).toBeUndefined();
});
