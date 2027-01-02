import { describe, expect, it } from "vitest";

import { CalculationStrategy } from "../types/CalculationStrategy";
import { ColorMode } from "../types/ColorMode";
import { DeviceType } from "../types/DeviceType";
import { createEmptyFilters } from "../types/LibraryFilters";
import type { LibraryFilters } from "../types/LibraryFilters";
import type { PowerProfile } from "../types/PowerProfile";

import {
  applyFilters,
  applyFiltersExcept,
  computeFacetCounts,
  computeRanges,
  findFilterRecovery,
  identifierMatches,
  matchesSearch,
  searchProfiles,
} from "./libraryFiltering";

const createProfile = (overrides: Partial<PowerProfile> = {}): PowerProfile => ({
  manufacturer: { dirName: "signify", fullName: "Signify", aliases: [] },
  modelId: "LCA001",
  name: "Hue White A60",
  aliases: ["LWB010", "LWB014"],
  deviceType: DeviceType.LIGHT,
  colorModes: [ColorMode.BRIGHTNESS, ColorMode.COLOR_TEMP],
  updatedAt: new Date("2025-06-01T00:00:00Z"),
  createdAt: new Date("2024-01-01T00:00:00Z"),
  description: "",
  measureDevice: "Shelly Plug S",
  measureMethod: "script",
  measureDescription: "",
  calculationStrategy: CalculationStrategy.LUT,
  standbyPower: 0.4,
  standbyPowerOn: 0.5,
  maxPower: 9,
  authors: [{ name: "Bram", githubUsername: "bramstroker" }],
  subProfileCount: 0,
  minVersion: null,
  compatibleIntegrations: [],
  gtin: [],
  lutQuality: { score: 98.3, brightness: 98.3, colorTemp: 96.1 },
  usageStats: { installationCount: 12, deviceCount: 34, percentage: 1.5 },
  ...overrides,
});

const hueLight = createProfile();

const ikeaLight = createProfile({
  manufacturer: { dirName: "ikea", fullName: "IKEA", aliases: [] },
  modelId: "LED1836G9",
  name: "TRADFRI bulb E27",
  aliases: [],
  colorModes: [ColorMode.BRIGHTNESS],
  measureDevice: "Tapo P110",
  calculationStrategy: CalculationStrategy.LUT,
  authors: [{ name: "Ruben", githubUsername: "RubenKelevra" }],
  standbyPower: 0.2,
  maxPower: 11,
  createdAt: new Date("2025-03-01T00:00:00Z"),
  updatedAt: null,
  lutQuality: { score: 25.5, brightness: 25.5 },
  usageStats: { installationCount: 400, deviceCount: 800, percentage: 20 },
});

const sonoffSwitch = createProfile({
  manufacturer: { dirName: "sonoff", fullName: "Sonoff", aliases: [] },
  modelId: "S31",
  name: "Smart plug",
  aliases: [],
  deviceType: DeviceType.SMART_SWITCH,
  colorModes: [],
  measureMethod: "manual",
  measureDevice: "Shelly Plug S",
  calculationStrategy: CalculationStrategy.FIXED,
  standbyPower: 0.9,
  maxPower: null,
  authors: [{ name: "Bram", githubUsername: "bramstroker" }],
  createdAt: new Date("2023-01-01T00:00:00Z"),
  lutQuality: null,
  usageStats: { installationCount: 5, deviceCount: 5, percentage: 0.1 },
  updatedAt: new Date("2023-02-01T00:00:00Z"),
});

const profiles = [hueLight, ikeaLight, sonoffSwitch];

type FilterOverrides = Partial<Omit<LibraryFilters, "facets">> & {
  facets?: Partial<LibraryFilters["facets"]>;
};

const withFilters = (overrides: FilterOverrides): LibraryFilters => ({
  ...createEmptyFilters(),
  ...overrides,
  facets: { ...createEmptyFilters().facets, ...overrides.facets },
});

const modelIds = (result: PowerProfile[]) => result.map((profile) => profile.modelId);

describe("identifierMatches", () => {
  const first = createProfile({ modelId: "929002471901", gtin: ["8719514288195"] });
  const other = createProfile({
    modelId: "LTA011",
    aliases: ["929002471901"],
    legacyIds: ["Old-ID"],
    gtin: ["8719514288195"],
  });
  const catalog = [first, other];

  it("explains an exact model ID that another profile lists as an alias", () => {
    for (const term of ["929002471901", "Signify 929002471901"]) {
      const matches = identifierMatches(catalog, term);
      expect(matches.get(first)).toBe("model");
      expect(matches.get(other)).toBe("alias");
    }
    expect(identifierMatches(catalog, "old-id").get(other)).toBe("alias");
  });

  it("counts profiles sharing a barcode and never promotes partial or fuzzy hits", () => {
    expect([...identifierMatches(catalog, "8719514288195").values()]).toEqual([
      "barcode",
      "barcode",
    ]);
    for (const term of ["", "87195142", "LTA", "Signfy", "Hue White A60"]) {
      expect(identifierMatches(catalog, term).size).toBe(0);
    }
  });
});

describe("applyFilters", () => {
  it("returns everything when no filter is active", () => {
    expect(applyFilters(profiles, createEmptyFilters())).toHaveLength(3);
  });

  it("filters on a single facet value", () => {
    const result = applyFilters(profiles, withFilters({ facets: { manufacturer: ["IKEA"] } }));

    expect(modelIds(result)).toEqual(["LED1836G9"]);
  });

  it("matches facet values case-insensitively", () => {
    const result = applyFilters(profiles, withFilters({ facets: { manufacturer: ["ikea"] } }));

    expect(modelIds(result)).toEqual(["LED1836G9"]);
  });

  it("ORs multiple values within one facet", () => {
    const result = applyFilters(
      profiles,
      withFilters({ facets: { deviceType: ["light", "smart_switch"] } }),
    );

    expect(modelIds(result)).toEqual(["LCA001", "LED1836G9", "S31"]);
  });

  it("ANDs across different facets", () => {
    const result = applyFilters(
      profiles,
      withFilters({ facets: { deviceType: ["light"], measureDevice: ["Shelly Plug S"] } }),
    );

    expect(modelIds(result)).toEqual(["LCA001"]);
  });

  it("matches a color mode contained in the profile's array", () => {
    const result = applyFilters(profiles, withFilters({ facets: { colorMode: ["color_temp"] } }));

    expect(modelIds(result)).toEqual(["LCA001"]);
  });

  it("filters on the LUT quality band", () => {
    expect(
      modelIds(applyFilters(profiles, withFilters({ facets: { qualityBand: ["Poor"] } }))),
    ).toEqual(["LED1836G9"]);
  });

  it("keeps profiles without a LUT under the not applicable band", () => {
    expect(
      modelIds(
        applyFilters(profiles, withFilters({ facets: { qualityBand: ["Not applicable"] } })),
      ),
    ).toEqual(["S31"]);
  });

  it("matches an author by display name or by github username", () => {
    expect(modelIds(applyFilters(profiles, withFilters({ facets: { author: ["Bram"] } })))).toEqual(
      ["LCA001", "S31"],
    );
    expect(
      modelIds(applyFilters(profiles, withFilters({ facets: { author: ["bramstroker"] } }))),
    ).toEqual(["LCA001", "S31"]);
  });

  it("matches each author on a multi-author profile", () => {
    const profile = createProfile({
      authors: [
        { name: "Bram", githubUsername: "bramstroker" },
        { name: "Contributor Two", githubUsername: "contributor-two" },
      ],
    });

    expect(
      modelIds(applyFilters([profile], withFilters({ facets: { author: ["contributor-two"] } }))),
    ).toEqual(["LCA001"]);
  });

  it("filters on a numeric range", () => {
    const result = applyFilters(profiles, withFilters({ ranges: { standbyPower: [0.3, 1] } }));

    expect(modelIds(result)).toEqual(["LCA001", "S31"]);
  });

  it("excludes profiles without a value for an active range", () => {
    const result = applyFilters(profiles, withFilters({ ranges: { maxPower: [0, 100] } }));

    expect(modelIds(result)).toEqual(["LCA001", "LED1836G9"]);
  });

  it("filters on a created-after date", () => {
    const result = applyFilters(profiles, withFilters({ createdAfter: "2024-06-01" }));

    expect(modelIds(result)).toEqual(["LED1836G9"]);
  });

  it("combines search with facets", () => {
    const result = applyFilters(
      profiles,
      withFilters({ search: "tradfri", facets: { deviceType: ["light"] } }),
    );

    expect(modelIds(result)).toEqual(["LED1836G9"]);
  });
});

describe("matchesSearch", () => {
  it("matches on model id, name, aliases and manufacturer", () => {
    expect(matchesSearch(hueLight, "lca0")).toBe(true);
    expect(matchesSearch(hueLight, "hue white")).toBe(true);
    expect(matchesSearch(hueLight, "LWB014")).toBe(true);
    expect(matchesSearch(hueLight, "signify")).toBe(true);
  });

  it("matches words spread across different fields", () => {
    // The real "amazon echo" case: manufacturer holds one word, the name the other.
    const echoDot = createProfile({
      manufacturer: { dirName: "amazon", fullName: "Amazon", aliases: [] },
      modelId: "B7W644",
      name: "Echo Dot (Gen4) with clock",
      aliases: ["A2H4LV5GIZ1JFT"],
    });

    expect(matchesSearch(echoDot, "amazon echo")).toBe(true);
    expect(matchesSearch(echoDot, "echo amazon")).toBe(true);
    expect(matchesSearch(echoDot, "amazon dot gen4")).toBe(true);
    expect(matchesSearch(echoDot, "amazon hue")).toBe(false);
  });

  it("ignores extra whitespace between and around words", () => {
    expect(matchesSearch(hueLight, "  signify   lca001 ")).toBe(true);
  });

  it("requires every word to match", () => {
    expect(matchesSearch(hueLight, "signify nonsense")).toBe(false);
  });

  it("matches on device type and color mode", () => {
    expect(matchesSearch(hueLight, "light")).toBe(true);
    expect(matchesSearch(hueLight, "color_temp")).toBe(true);
    expect(matchesSearch(hueLight, "color temp")).toBe(true);
    expect(matchesSearch(hueLight, "signify light")).toBe(true);
    expect(matchesSearch(sonoffSwitch, "light")).toBe(false);
  });

  it("matches manufacturer aliases and searchable profile metadata", () => {
    const profile = createProfile({
      manufacturer: {
        dirName: "tp-link",
        fullName: "TP-Link",
        aliases: ["Kasa"],
      },
      measureDevice: "Tapo P110",
      compatibleIntegrations: ["deCONZ"],
      deviceSpecs: {
        socket: ["E27"],
        formFactor: "bulb",
        connectivity: ["zigbee", "bluetooth"],
      },
    });

    for (const term of [
      "tplink",
      "kasa",
      "deconz",
      "e27",
      "bulb",
      "zigbee",
      "bluetooth",
      "script",
      "lut",
      "bramstroker",
    ]) {
      expect(matchesSearch(profile, term), term).toBe(true);
    }
  });

  it("folds diacritics and punctuation", () => {
    const profile = createProfile({ name: "TRÅDFRI Wi-Fi bulb" });

    expect(matchesSearch(profile, "tradfri")).toBe(true);
    expect(matchesSearch(profile, "wifi")).toBe(true);
    expect(matchesSearch(profile, "wi fi")).toBe(true);
  });

  it("combines a name and socket with voltage and light output, with or without spaces", () => {
    const bulb = createProfile({
      mainsVoltage: 230,
      deviceSpecs: { socket: ["E27"], lumens: 800 },
    });
    const brighter = createProfile({ ...bulb, deviceSpecs: { socket: ["E27"], lumens: 1800 } });
    const otherVoltage = createProfile({ ...bulb, mainsVoltage: 120 });
    for (const term of ["Hue E27 230V 800lm", "800 lm Hue 230 V E27", "Hue 800 lumens 230 volts"]) {
      expect(searchProfiles([brighter, otherVoltage, bulb], term)).toEqual([bulb]);
    }
    expect(matchesSearch(bulb, "30V")).toBe(false);
    expect(matchesSearch(createProfile({ name: "Hue E27 1600 lm" }), "1600lm")).toBe(true);
    expect(matchesSearch(bulb, "230 V 800 lm E26")).toBe(false);
  });

  it("does not mistake the product suffix Plus for a plug", () => {
    const plus = createProfile({
      name: "Echo Plus",
      deviceSpecs: { connectivity: ["zigbee", "wifi"] },
    });
    const plug = createProfile({
      name: "Socket",
      deviceSpecs: { formFactor: "plug", connectivity: ["zigbee", "wifi"] },
    });
    for (const term of ["Zigbee plug", "Wi-Fi plugs", "wifi plug"]) {
      expect(searchProfiles([plus, plug], term)).toEqual([plug]);
    }
    expect(searchProfiles([plug, plus], "plus")).toEqual([plus]);
  });

  it("finds Fire TV Stick by its common name without turning it into a discovery alias", () => {
    const stick = createProfile({
      manufacturer: { fullName: "Amazon", dirName: "amazon", aliases: [] },
      name: "Fire TV Stick 4K (1st generation)",
      modelId: "E9L29Y",
      aliases: ["AFTMM", "AFTMM (Fire TV)", "AKPGW064GI9HE"],
    });
    const tv = createProfile({ name: "Fire TV 4K" });
    for (const term of ["firestick", "Amazon Firestick 4K", "fire stick", "Fire TV Stick"]) {
      expect(searchProfiles([tv, stick], term)).toEqual([stick]);
    }
    expect(identifierMatches([stick], "firestick").size).toBe(0);
  });

  it("matches the two parts of TP-Link together", () => {
    const tp = createProfile({
      manufacturer: { fullName: "TP-Link", dirName: "tp-link", aliases: [] },
    });
    const other = createProfile({ modelId: "TP02", name: "Pure Cool Link" });
    for (const term of ["tp link", "tp-link", "tplink"]) {
      expect(searchProfiles([other, tp], term)).toEqual([tp]);
    }
  });

  it("tolerates small spelling mistakes and adjacent letter swaps", () => {
    expect(matchesSearch(hueLight, "signfy")).toBe(true);
    expect(matchesSearch(hueLight, "singify")).toBe(true);
    expect(matchesSearch(ikeaLight, "tradfry")).toBe(true);
  });

  it("keeps short terms and identifiers exact", () => {
    expect(matchesSearch(hueLight, "lca002")).toBe(false);
    expect(matchesSearch(hueLight, "e26")).toBe(false);
    expect(matchesSearch(sonoffSwitch, "s30")).toBe(false);
  });

  it("matches everything on an empty or whitespace term", () => {
    expect(matchesSearch(hueLight, "")).toBe(true);
    expect(matchesSearch(hueLight, "   ")).toBe(true);
  });
});

describe("computeFacetCounts", () => {
  it("counts values and sorts by descending count", () => {
    expect(computeFacetCounts(profiles, "deviceType")).toEqual([
      { value: "light", count: 2 },
      { value: "smart_switch", count: 1 },
    ]);
  });

  it("counts each entry of a multi-valued facet", () => {
    expect(computeFacetCounts(profiles, "colorMode")).toEqual([
      { value: "brightness", count: 2 },
      { value: "color_temp", count: 1 },
    ]);
  });

  it("buckets every profile into exactly one LUT quality band", () => {
    expect(computeFacetCounts(profiles, "qualityBand")).toEqual([
      { value: "Excellent", count: 1 },
      { value: "Not applicable", count: 1 },
      { value: "Poor", count: 1 },
    ]);
  });

  it("lists authors by display name only, not by github username", () => {
    expect(computeFacetCounts(profiles, "author")).toEqual([
      { value: "Bram", count: 2 },
      { value: "Ruben", count: 1 },
    ]);
  });
});

describe("applyFiltersExcept", () => {
  it("ignores the named facet so its own counts stay meaningful", () => {
    const filters = withFilters({ facets: { deviceType: ["light"] } });

    expect(modelIds(applyFiltersExcept(profiles, filters, "deviceType"))).toEqual([
      "LCA001",
      "LED1836G9",
      "S31",
    ]);
    expect(modelIds(applyFiltersExcept(profiles, filters, "manufacturer"))).toEqual([
      "LCA001",
      "LED1836G9",
    ]);
  });
});

describe("computeRanges", () => {
  it("derives inclusive bounds and skips profiles without a value", () => {
    expect(computeRanges(profiles)).toEqual({
      standbyPower: [0, 1],
      maxPower: [9, 11],
      installationCount: [5, 400],
    });
  });

  it("omits a key when no profile carries a value", () => {
    const withoutMaxPower = profiles.map((profile) => ({ ...profile, maxPower: null }));

    expect(computeRanges(withoutMaxPower).maxPower).toBeUndefined();
  });
});

describe("device metadata facets", () => {
  const bulb = createProfile({
    modelId: "LCA001",
    deviceSpecs: {
      socket: ["E26", "E27"],
      formFactor: "bulb",
      lumens: 806,
      connectivity: ["zigbee"],
    },
    mainsVoltage: 230,
  });
  const spot = createProfile({
    modelId: "GU10",
    deviceSpecs: {
      socket: ["GU10"],
      formFactor: "spot",
      lumens: 350,
      connectivity: ["wifi", "bluetooth"],
    },
    mainsVoltage: 120,
  });
  const plug = createProfile({ modelId: "PLUG" });

  it("filters on the socket a light fits", () => {
    const filters = {
      ...createEmptyFilters(),
      facets: { ...createEmptyFilters().facets, socket: ["E27"] },
    };

    expect(applyFilters([bulb, spot, plug], filters).map((profile) => profile.modelId)).toEqual([
      "LCA001",
    ]);
  });

  it("counts every socket a profile fits", () => {
    expect(computeFacetCounts([bulb], "socket")).toEqual([
      { value: "E26", count: 1 },
      { value: "E27", count: 1 },
    ]);
  });

  it("matches a profile on any one of its protocols", () => {
    const filters = {
      ...createEmptyFilters(),
      facets: { ...createEmptyFilters().facets, connectivity: ["bluetooth"] },
    };

    expect(applyFilters([bulb, spot, plug], filters).map((profile) => profile.modelId)).toEqual([
      "GU10",
    ]);
  });

  it("groups supply voltages into two bands", () => {
    const counts = computeFacetCounts([bulb, spot, plug], "mainsVoltage");

    // Equal counts fall back to alphabetical order.
    expect(counts).toEqual([
      { value: "120 V", count: 1 },
      { value: "230 V", count: 1 },
    ]);
  });

  it("leaves a profile without device specs out of those facets", () => {
    const counts = computeFacetCounts([bulb, spot, plug], "socket");

    expect(counts.reduce((total, option) => total + option.count, 0)).toBe(3);
  });

  it("filters on brightness", () => {
    const filters = {
      ...createEmptyFilters(),
      ranges: { lumens: [500, 1000] as [number, number] },
    };

    expect(applyFilters([bulb, spot, plug], filters).map((profile) => profile.modelId)).toEqual([
      "LCA001",
    ]);
  });
});

describe("search", () => {
  it("prioritises the manufacturer's exact product over aliases, metadata and typos", () => {
    const manufacturer = { dirName: "shelly", fullName: "Shelly", aliases: [] };
    const plug = createProfile({ manufacturer, name: "Plug S", modelId: "SHPLG-S" });
    const alias = createProfile({ aliases: ["Shelly Plug S"] });
    const other = createProfile({ manufacturer, name: "Plug M Gen3" });
    const typo = createProfile({ name: "Shelly Plog S" });
    const rows = [typo, other, alias, plug];
    expect(searchProfiles(rows, "shelly plug s")).toEqual([plug, alias, other, typo]);
    expect(searchProfiles(rows, "Shelly SHPLG-S")[0]).toBe(plug);
    expect(searchProfiles(rows, "shplgs")[0]).toBe(plug);
  });

  it("preserves ties and prefers exact spelling before compact spellings", () => {
    const mini = createProfile({ name: "WiFi Mini" });
    const hyphenated = createProfile({ name: "Wi-Fi Mini" });
    const twin = createProfile({ name: "Wi-Fi Mini", modelId: "LCA002" });
    expect(searchProfiles([mini, hyphenated, twin], "Signify Wi-Fi Mini")).toEqual([
      hyphenated,
      twin,
      mini,
    ]);
  });

  it("ranks an exact model or barcode before a partial match", () => {
    const partial = createProfile({ modelId: "Beam 2", gtin: ["123456789"] });
    const exact = createProfile({ modelId: "Beam", gtin: ["12345678"] });
    for (const term of ["beam", "12345678"]) {
      expect(searchProfiles([partial, exact], term)).toEqual([exact, partial]);
    }
  });

  it("finds a profile by the barcode on its box", () => {
    const profile = createProfile({ gtin: ["8719514291218"] });

    expect(matchesSearch(profile, "8719514291218")).toBe(true);
  });

  it("does not search the device used to measure a profile", () => {
    const profile = createProfile({ measureDevice: "Tapo P110" });

    expect(matchesSearch(profile, "Tapo P110")).toBe(false);
  });
});

it("reuses normalized search results across facets and replaces them when the dataset changes", () => {
  const profiles = [createProfile(), createProfile({ name: "TRÅDFRI" })];
  const first = searchProfiles(profiles, "tradfri");
  expect(first).toHaveLength(1);
  expect(searchProfiles(profiles, " TRÅDFRI ")).toBe(first);
  expect(searchProfiles([...profiles], "tradfri")).not.toBe(first);
  expect(searchProfiles(profiles, "hue")).toEqual([profiles[0]]);
  expect(searchProfiles(profiles, "")).toBe(profiles);
});

it("keeps other filters usable while installation counts are unavailable", () => {
  const profile = createProfile({
    usageStats: { available: false, installationCount: 0, deviceCount: 0, percentage: 0 },
  });
  const filters = createEmptyFilters();
  filters.ranges.installationCount = [100, 500];
  expect(applyFilters([profile], filters)).toEqual([profile]);
  expect(computeRanges([profile]).installationCount).toBeUndefined();
  filters.search = "nonexistent-model";
  expect(applyFilters([profile], filters)).toEqual([]);
});

it("keeps cached fuzzy candidates independent for each word and query", () => {
  const profiles = [
    createProfile({ name: "Philips Tradfri", modelId: "one" }),
    createProfile({ name: "Philips Hue", modelId: "two" }),
    createProfile({ name: "Tradfri bulb", modelId: "three" }),
    createProfile({ name: "Philips Tradfri", modelId: "four" }),
  ];
  expect(searchProfiles(profiles, "philps tradfry")).toEqual([profiles[0], profiles[3]]);
  expect(searchProfiles(profiles, "tradfry philps")).toEqual([profiles[0], profiles[3]]);
  expect(searchProfiles(profiles, "philps")).toEqual([profiles[0], profiles[1], profiles[3]]);
  expect(searchProfiles(profiles, "tradfry")).toEqual([profiles[0], profiles[2], profiles[3]]);
});

describe("findFilterRecovery", () => {
  it("keeps the query and all compatible filters, even for an alias", () => {
    const filters = withFilters({
      search: "LWB010",
      facets: { manufacturer: ["IKEA", "Sonoff"], deviceType: ["light"] },
    });
    expect(findFilterRecovery(profiles, filters)).toEqual({
      kind: "facet",
      key: "manufacturer",
      count: 1,
    });
    expect(filters.facets.manufacturer).toEqual(["IKEA", "Sonoff"]);
  });

  it("selects the smallest nonempty result set", () => {
    const filters = withFilters({ facets: { manufacturer: ["Sonoff"], deviceType: ["light"] } });
    expect(findFilterRecovery(profiles, filters)).toEqual({
      kind: "facet",
      key: "deviceType",
      count: 1,
    });
  });

  it("checks date and range filters using the same rules as the grid", () => {
    expect(
      findFilterRecovery(profiles, withFilters({ search: "LCA001", createdAfter: "2025-01-01" })),
    ).toEqual({ kind: "date", count: 1 });
    expect(
      findFilterRecovery(
        profiles,
        withFilters({ search: "LCA001", ranges: { standbyPower: [1, 2] } }),
      ),
    ).toEqual({ kind: "range", key: "standbyPower", count: 1 });
  });

  it("clears just the query when filters still yield results, and never offers a dead end", () => {
    expect(
      findFilterRecovery(
        profiles,
        withFilters({ search: "missing123", facets: { manufacturer: ["IKEA"] } }),
      ),
    ).toEqual({ kind: "search", count: 1 });
    expect(
      findFilterRecovery(
        profiles,
        withFilters({
          search: "missing123",
          facets: { manufacturer: ["IKEA"], deviceType: ["fan"] },
        }),
      ),
    ).toBeNull();
    expect(findFilterRecovery(profiles, withFilters({ search: "missing123" }))).toBeNull();
  });
});

describe("setup and power filters", () => {
  const automatic = createProfile({
    deviceSpecs: { powerMonitoring: false },
    standbyPower: 0,
    standbyPowerEstimated: true,
    compatibleIntegrations: ["hue", "zha"],
  });
  const manual = createProfile({
    discoveryBy: "manual",
    deviceSpecs: { powerMonitoring: true },
  });
  const unknown = createProfile({ discoveryBy: "other", standbyPower: null });
  const filter = (facets: FilterOverrides["facets"]) =>
    applyFilters([automatic, manual, unknown], withFilters({ facets }));
  it("uses entity discovery by default and includes zero watt estimates", () => {
    expect(
      filter({
        discovery: ["automatic"],
        powerMonitoring: ["no"],
        integration: ["ZHA"],
        standbySource: ["estimated"],
      }),
    ).toEqual([automatic]);
    expect(
      filter({ discovery: ["manual"], powerMonitoring: ["yes"], standbySource: ["reported"] }),
    ).toEqual([manual]);
  });
  it("does not infer monitoring or standby measurements from missing data", () => {
    expect(filter({ powerMonitoring: ["no", "yes"] })).toEqual([automatic, manual]);
    expect(filter({ standbySource: ["estimated", "reported"] })).toEqual([automatic, manual]);
    expect(filter({ discovery: ["automatic", "manual"] })).toEqual([automatic, manual]);
  });
});

it("filters by maximum connected load independently of consumption and excludes missing ratings", () => {
  const plug = createProfile({
    deviceType: DeviceType.SMART_SWITCH,
    deviceSpecs: { maxLoadWatts: 2500 },
    maxPower: 1,
  });
  const dimmer = createProfile({
    deviceType: DeviceType.SMART_DIMMER,
    deviceSpecs: { maxLoadWatts: 350 },
  });
  const profiles = [plug, dimmer, createProfile({ maxPower: 2500 })];
  expect(computeRanges(profiles).maxLoadWatts).toEqual([350, 2500]);
  expect(applyFilters(profiles, withFilters({ ranges: { maxLoadWatts: [600, 2500] } }))).toEqual([
    plug,
  ]);
  expect(applyFilters(profiles, withFilters({ ranges: { maxLoadWatts: [350, 350] } }))).toEqual([
    dimmer,
  ]);
});
