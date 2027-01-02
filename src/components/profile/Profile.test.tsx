import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";

import type { Summary } from "../../api/analytics.api";
import { CalculationStrategy } from "../../types/CalculationStrategy";
import { DeviceType } from "../../types/DeviceType";
import type { PowerProfile } from "../../types/PowerProfile";

import { DeviceDetails } from "./ProfileAttributesTab";
import { MeasurementCredits } from "./ProfileIdentity";
import { ProfileMetrics } from "./ProfileMetrics";
import { effectiveProfile } from "./profilePower";

describe("ProfileMetrics", () => {
  it("renders analytics in the server-generated markup", () => {
    const profile = {
      usageStats: {
        installationCount: 12,
        deviceCount: 14,
        percentage: 1.2,
      },
    } as PowerProfile;
    const summary = {
      sampled_installations: 1000,
      snapshots: 10,
      marketplace_installs: 500,
      github_stars: 1200,
      total_sensors: 42000,
      contributors: 250,
    } satisfies Summary;

    const html = renderToStaticMarkup(
      <MemoryRouter>
        <ProfileMetrics profile={profile} summary={summary} />
      </MemoryRouter>,
    );

    expect(html).toContain("Community usage");
    expect(html).toContain("<strong>12</strong> installations");
    expect(html).toContain("1.2% of 1,000 opted-in installations");
    expect(html).toContain("How to opt in to analytics");
    expect(html).toContain("<strong>14</strong> sensors");
  });
});

it("shows the selected variant's credit and the two independent meter scopes", () => {
  const parent: PowerProfile = {
    name: "Example Plug",
    modelId: "P1",
    colorModes: [],
    createdAt: new Date("2026-03-04"),
    description: null,
    measureDescription: null,
    calculationStrategy: CalculationStrategy.FIXED,
    standbyPower: 0.3,
    standbyPowerEstimated: true,
    authors: [],
    subProfileCount: 1,
    compatibleIntegrations: [],
    usageStats: { installationCount: 0, deviceCount: 0, percentage: 0 },
    manufacturer: { fullName: "Example", dirName: "example", aliases: [] },
    measurementSources: [{ type: "manufacturer_lab", name: "Parent lab" }],
    deviceType: DeviceType.SMART_SWITCH,
    aliases: ["Example Plug"],
    gtin: ["00001234"],
  };
  const variant = effectiveProfile(
    parent,
    {},
    {
      standby_power_estimated: false,
      measurement_sources: [
        {
          type: "manufacturer_lab",
          name: "Variant lab",
          credit: "Provided by Example",
          fields: ["standby_power"],
          measured_on: "2026-03-04",
          url: "https://example.org/lab",
        },
      ],
      device_specs: {
        power_monitoring: true,
        metering_scope: {
          power: "load_only",
          energy: "load_and_device",
          url: "javascript:alert(1)",
        },
      },
    },
  );
  const html = renderToStaticMarkup(
    <MemoryRouter>
      <MeasurementCredits measurementSources={variant.measurementSources} />
      <DeviceDetails profile={variant} />
    </MemoryRouter>,
  );
  expect(variant.standbyPowerEstimated).toBe(false);
  expect(html).toContain("Standby power");
  expect(html).toContain("Provided by Example");
  expect(html).toContain('href="https://example.org/lab"');
  expect(html).toContain("2026-03-04");
  expect(html).not.toContain("Parent lab");
  expect(html).toContain("Connected load only");
  expect(html).toContain("Connected load and device consumption");
  expect(html).not.toContain("javascript:");
});
