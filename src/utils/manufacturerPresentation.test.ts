import { describe, expect, it } from "vitest";

import type { Manufacturer, PowerProfile } from "../types/PowerProfile";

import { manufacturerLibraryIntroduction, manufacturerPageTitle } from "./manufacturerPresentation";

const manufacturer: Manufacturer = {
  dirName: "example",
  fullName: "Example Devices",
  aliases: [],
  description: "A specialist connected-device manufacturer.",
};

const profile = (deviceType: string, name = "Model A") =>
  ({ deviceType, name, modelId: "A19" }) as PowerProfile;

describe("manufacturer presentation", () => {
  it("uses the actual coverage without repeating the separate brand biography", () => {
    const introduction = manufacturerLibraryIntroduction(manufacturer, [
      profile("smart_switch"),
      profile("light"),
      profile("light"),
    ]);

    expect(introduction).not.toContain(manufacturer.description);
    expect(introduction).toContain("3 Example Devices power profiles");
    expect(introduction).toContain("lights and smart switches");
  });

  it("identifies a single model instead of inviting a comparison", () => {
    expect(manufacturerLibraryIntroduction(manufacturer, [profile("light")])).toContain(
      "Example Devices A19 power profile",
    );
    expect(
      manufacturerLibraryIntroduction(manufacturer, [
        { ...profile("light"), modelId: "Example Devices A19" },
      ]),
    ).not.toContain("Example Devices Example Devices");
    expect(manufacturerPageTitle(manufacturer, [profile("light")])).toBe(
      "Example Devices power consumption",
    );
  });

  it("mentions retail product lines only when present", () => {
    const ikea = { fullName: "IKEA", dirName: "ikea", aliases: [] };
    const signify = { fullName: "Signify", dirName: "signify", aliases: [] };
    const profiles = [profile("light", "TRADFRI E27"), profile("light", "KAJPLATS E27")];
    expect(manufacturerPageTitle(ikea, profiles)).toContain("IKEA TRÅDFRI and KAJPLATS");
    expect(manufacturerPageTitle(ikea, [profiles[0]])).not.toContain("KAJPLATS");
    expect(manufacturerPageTitle(signify, [profile("light", "Hue White")])).toContain(
      "Philips Hue",
    );
    expect(manufacturerPageTitle(signify, [profile("network")])).not.toContain("Hue");
  });
});
