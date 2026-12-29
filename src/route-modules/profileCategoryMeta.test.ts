import type { MetaDescriptor } from "react-router";
import { afterEach, describe, expect, it } from "vitest";

import { SITE_URL } from "../config/site";
import { libraryQuery, type LibraryData } from "../queries/library.query";
import { queryClient } from "../queryClient";
import type { Manufacturer, PowerProfile } from "../types/PowerProfile";
import { categoryProfileFromRow, categoryProfileRow } from "../utils/categoryProfileRow";

import { meta as categoryIndexMeta } from "./profile-categories";
import { loader, meta as categoryMeta, profileCategoryStructuredData } from "./profile-category";

const signify: Manufacturer = { dirName: "signify", fullName: "Signify", aliases: [] };
const profile = {
  manufacturer: signify,
  modelId: "LCA001",
  name: "Hue White and Color Ambiance A60",
  deviceType: "light",
  colorModes: ["brightness", "color_temp", "hs"],
  authors: [],
  aliases: ["LCA-001"],
  gtin: ["12345678"],
  deviceSpecs: { socket: ["E27"], lumens: 800, connectivity: ["zigbee"] },
  mainsVoltage: 230,
  createdAt: new Date("2025-01-01"),
  usageStats: { installationCount: 1, deviceCount: 1, percentage: 1 },
} as unknown as PowerProfile;

const read = (descriptors: MetaDescriptor[]) => ({
  title: (descriptors.find((entry) => "title" in entry) as { title?: string } | undefined)?.title,
  canonical: (
    descriptors.find((entry) => "rel" in entry && entry.rel === "canonical") as
      { href?: string } | undefined
  )?.href,
  robots: (
    descriptors.find((entry) => "name" in entry && entry.name === "robots") as
      { content?: string } | undefined
  )?.content,
});

describe("profile category metadata", () => {
  it("gives the category index a clean canonical", () => {
    const deviceTypes = read(
      categoryIndexMeta({ location: { pathname: "/device-types" } } as never) as MetaDescriptor[],
    );

    expect(deviceTypes).toMatchObject({
      title: "Device types · Powercalc profile library",
      canonical: `${SITE_URL}/device-types`,
    });
  });

  it("describes a category as an indexable collection of profiles", () => {
    const data = {
      value: "light",
      profiles: [categoryProfileFromRow(categoryProfileRow(profile))],
    };
    const metadata = read(
      categoryMeta({
        loaderData: data,
        location: { pathname: "/device-types/light" },
      } as never) as MetaDescriptor[],
    );
    const graph = profileCategoryStructuredData(data);

    expect(metadata).toMatchObject({
      title: "Light power profiles · Powercalc profile library",
      canonical: `${SITE_URL}/device-types/light`,
      robots: undefined,
    });
    expect(graph.map((entry) => entry["@type"])).toEqual(["BreadcrumbList", "CollectionPage"]);
    expect(graph[1]).toMatchObject({ mainEntity: { numberOfItems: 1 } });
  });

  it("marks missing categories as noindex", () => {
    const metadata = read(
      categoryMeta({
        location: { pathname: "/device-types/nope" },
        error: new Error("missing"),
      } as never) as MetaDescriptor[],
    );

    expect(metadata.robots).toBe("noindex, follow");
  });
});

describe("profile category loader", () => {
  afterEach(() => queryClient.clear());

  it("does not redirect the generated data request for a canonical category", async () => {
    queryClient.setQueryData(libraryQuery().queryKey, {
      powerProfiles: [profile],
    } as LibraryData);

    const data = await loader({
      params: { categoryName: "light" },
      request: new Request("http://localhost/device-types/light.data"),
    } as never);
    expect(data.value).toBe("light");
    expect(data.profiles.map(categoryProfileFromRow)).toMatchObject([
      {
        modelId: profile.modelId,
        deviceType: profile.deviceType,
        deviceSpecs: profile.deviceSpecs,
        mainsVoltage: 230,
        gtin: profile.gtin,
        aliases: profile.aliases,
        createdAt: profile.createdAt,
        usageStats: profile.usageStats,
      },
    ]);
  });
});

it("preserves multi-value category filters and identifiers through compact rows", () => {
  const entry: PowerProfile = {
    ...profile,
    aliases: ["LCA", "Hue A60"],
    legacyIds: ["First", "Second"],
    gtin: ["00123456", "87654321"],
    deviceSpecs: { socket: ["E26", "E27"], connectivity: ["wifi", "zigbee"] },
  };
  expect(categoryProfileFromRow(categoryProfileRow(entry))).toMatchObject({
    aliases: entry.aliases,
    legacyIds: entry.legacyIds,
    gtin: entry.gtin,
    deviceSpecs: entry.deviceSpecs,
    createdAt: entry.createdAt,
  });
});
