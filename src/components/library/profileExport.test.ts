import { describe, expect, it } from "vitest";

import type { PowerProfile } from "../../types/PowerProfile";

import { serializeProfiles } from "./profileExport";

const profile = {
  manufacturer: { dirName: "acme", fullName: "Åcme, Inc." },
  modelId: "=1+1",
  name: 'LED "white"\nE27',
  gtin: ["00001", "00002"],
  authors: [{ name: "  @user", email: "private@example.com" }],
  aliases: ["A", "B"],
  standbyPower: 0,
  maxPower: null,
  createdAt: new Date("2026-03-04T00:00:00Z"),
  updatedAt: new Date("invalid"),
  usageStats: { available: false, installationCount: 0 },
} as PowerProfile;

describe("profile downloads", () => {
  it("keeps typed values and omits private or unavailable fields", () => {
    const result = serializeProfiles([profile], "json");
    expect(JSON.parse(result)).toMatchObject([
      {
        manufacturer: "Åcme, Inc.",
        model_id: "=1+1",
        name: profile.name,
        created_at: "2026-03-04T00:00:00.000Z",
        updated_at: null,
        standby_power_w: 0,
        max_power_w: null,
        installation_count: null,
        gtin: ["00001", "00002"],
        profile_url: "https://library.powercalc.nl/profiles/acme/1-1",
      },
    ]);
    expect(result).not.toContain("private@example.com");
  });
  it("protects spreadsheet cells, quotes embedded punctuation and preserves Unicode", () => {
    const csv = serializeProfiles([profile], "csv");
    expect(csv).toMatch(/^\uFEFFmanufacturer,manufacturer_id,model_id/u);
    expect(csv).toContain(`"Åcme, Inc.","acme","'=1+1","LED ""white""\nE27"`);
    expect(csv).toContain(`"'  @user"`);
    expect(csv).toContain('"00001 | 00002"');
    expect(csv).not.toContain("private@example.com");
    expect(csv.endsWith("\r\n")).toBe(true);
  });
});

it("exports load ratings, meter scopes and scoped manufacturer credits", () => {
  const source = {
    type: "manufacturer_lab" as const,
    name: "Example",
    credit: "Example Labs",
    fields: ["standby_power"],
  };
  const item = {
    ...profile,
    measurementSources: [source],
    deviceSpecs: {
      maxLoadWatts: 600,
      powerMonitoring: true,
      meteringScope: { power: "load_only" as const },
    },
  };
  expect(JSON.parse(serializeProfiles([item], "json"))[0]).toMatchObject({
    measurement_sources: [source],
    max_load_w: 600,
    metering_scope: { power: "load_only" },
  });
  const csv = serializeProfiles([item], "csv");
  expect(csv).toContain("Example Labs");
  expect(csv).toContain("load_only");
});
