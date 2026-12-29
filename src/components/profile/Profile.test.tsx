import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";

import type { Summary } from "../../api/analytics.api";
import type { PowerProfile } from "../../types/PowerProfile";

import { ProfileMetrics } from "./ProfileMetrics";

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
