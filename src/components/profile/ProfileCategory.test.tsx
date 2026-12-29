import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter, useLocation } from "react-router";
import { afterEach, describe, expect, it } from "vitest";

import { DEVICE_TYPE_CATEGORY } from "../../config/profileCategories";
import { CalculationStrategy } from "../../types/CalculationStrategy";
import { DeviceType } from "../../types/DeviceType";

import type { CategoryProfile } from "./CategoryProfiles";
import { ProfileCategory } from "./ProfileCategory";

const bulb: CategoryProfile = {
  manufacturer: { fullName: "Signify", dirName: "signify", aliases: ["Philips"] },
  name: "Hue White",
  modelId: "LCA001",
  aliases: [],
  deviceType: DeviceType.LIGHT,
  createdAt: new Date("2024-01-01"),
  calculationStrategy: CalculationStrategy.LUT,
  standbyPower: 0.3,
  usageStats: { installationCount: 20, deviceCount: 21, percentage: 1 },
  deviceSpecs: { socket: ["E26", "E27"], connectivity: ["zigbee", "bluetooth"], lumens: 800 },
};
const profiles = [
  bulb,
  {
    ...bulb,
    modelId: "LED123",
    manufacturer: { fullName: "IKEA", dirName: "ikea", aliases: [] },
    name: "TRÅDFRI",
    standbyPower: 0.1,
    createdAt: new Date("2025-01-01"),
    deviceSpecs: { socket: ["GU10"], connectivity: ["zigbee"] },
  },
  { ...bulb, modelId: "STRIP", name: "Light strip", standbyPower: null, deviceSpecs: null },
] satisfies CategoryProfile[];

const Location = () => <span data-testid="query">{useLocation().search}</span>;
const page = (query = "", rows = profiles) => (
  <MemoryRouter initialEntries={[`/device-types/light${query}`]}>
    <ProfileCategory value="light" profiles={rows} config={DEVICE_TYPE_CATEGORY} />
    <Location />
  </MemoryRouter>
);
const results = () => within(screen.getByTestId("category-profile-list")).getAllByRole("link");
const select = (name: string, value: string) =>
  fireEvent.change(screen.getByRole("combobox", { name }), { target: { value } });

describe("ProfileCategory", () => {
  afterEach(cleanup);

  it("searches within the category, combines filters and resets without losing sort", () => {
    render(page("?sort=newest&connectivity=zigbee"));
    expect(results()).toHaveLength(2);
    expect(results()[0]).toHaveTextContent("LED123");
    select("Socket", "E27");
    expect(results()).toHaveLength(1);
    expect(results()[0]).toHaveTextContent("LCA001");
    select("Manufacturer", "IKEA");
    expect(screen.getByRole("status")).toHaveTextContent("Showing 0 of 3 profiles");
    expect(screen.getByTestId("query")).toHaveTextContent("manufacturer=IKEA");
    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(screen.getByTestId("query").textContent).toBe("?sort=newest");
    expect(results()).toHaveLength(3);
    const input = screen.getByRole("searchbox", { name: "Search within this category" });
    fireEvent.change(input, { target: { value: "Philips Hue E27 800lm" } });
    expect(results()).toHaveLength(1);
    expect(results()[0]).toHaveTextContent("LCA001");
    fireEvent.change(input, { target: { value: "tradfri" } });
    expect(results()[0]).toHaveTextContent("LED123");
  });

  it("puts unknown readings last and excludes them from standby limits", () => {
    render(page("?socket=removed"));
    select("Sort by", "standby");
    expect(results().map((a) => a.getAttribute("href"))).toEqual([
      "/profiles/ikea/led123",
      "/profiles/signify/lca001",
      "/profiles/signify/strip",
    ]);
    select("Standby power", "0.1");
    expect(results()).toHaveLength(1);
    expect(results()[0]).toHaveTextContent("LED123");
  });

  it("keeps all links in static HTML, including the brand in compact results", () => {
    const rows = Array.from({ length: 26 }, (_, index) => ({ ...bulb, modelId: `LCA${index}` }));
    const container = document.createElement("div");
    container.innerHTML = renderToStaticMarkup(page("?q=unmatched", rows));
    expect(container.querySelectorAll('a[href^="/profiles/"]')).toHaveLength(rows.length);
    expect(container.querySelector('a[href="/profiles/signify/lca25"]')).toHaveTextContent(
      "Signify LCA25",
    );
    expect(container.querySelector('a[href="/compare/smart-bulbs"]')).toBeTruthy();
    expect(container.querySelector('a[href="/compare/echo-vs-nest"]')).toBeNull();
  });

  it("links from switches to the plug comparison and study, without redundant controls", () => {
    render(
      <MemoryRouter>
        <ProfileCategory
          value="smart_switch"
          profiles={[{ ...bulb, deviceType: DeviceType.SMART_SWITCH }]}
          config={DEVICE_TYPE_CATEGORY}
        />
      </MemoryRouter>,
    );
    expect(screen.queryByRole("searchbox")).toBeNull();
    expect(screen.getByRole("link", { name: /Smart plugs/ })).toHaveAttribute(
      "href",
      "/compare/smart-plugs",
    );
    expect(screen.getByRole("link", { name: /smart plug study/ })).toHaveAttribute(
      "href",
      "/research/smart-plug-standby-power",
    );
  });
});
