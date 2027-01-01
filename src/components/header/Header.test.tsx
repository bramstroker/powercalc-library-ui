import { cleanup, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it } from "vitest";

import { CurrencyProvider } from "../../context/CurrencyContext";

import { exploreCurrent } from "./exploreNavigation";
import { Header } from "./Header";

describe("Header", () => {
  afterEach(cleanup);

  it("renders the Explore navigation and marks the current route", () => {
    render(
      <MemoryRouter initialEntries={["/manufacturers"]}>
        <CurrencyProvider>
          <Header />
        </CurrencyProvider>
      </MemoryRouter>,
    );

    // jsdom does not implement native popover activation. Playwright exercises opening it.
    const trigger = screen.getByRole("button", { name: "Explore" });
    expect(trigger).toHaveAttribute("popovertarget", "explore-menu");
    const navigation = document.getElementById("explore-menu")!;
    expect(navigation).toHaveAttribute("popover", "auto");
    const items = within(navigation).getAllByRole("menuitem", { hidden: true });
    expect(items.map((item) => item.textContent)).toEqual([
      "Browse profiles",
      "Manufacturers",
      "Device types",
      "Compare devices",
      "Research",
      "Project statistics",
      "Usage analytics",
      "Contributors",
      "Contribute",
      "What's new",
      "Quick Start",
      "Measurement quality",
      "Developers",
      "About",
    ]);
    expect(within(navigation).getByText("Manufacturers")).toHaveAttribute("aria-current", "page");
    expect(within(navigation).getByText("Browse profiles")).not.toHaveAttribute("aria-current");
  });

  it.each([
    { resultCount: 20, totalCount: 20, label: "20 profiles" },
    { resultCount: 7, totalCount: 20, label: "7 of 20 profiles" },
  ])("shows $label in its live result status", ({ resultCount, totalCount, label }) => {
    render(
      <MemoryRouter>
        <CurrencyProvider>
          <Header resultCount={resultCount} totalCount={totalCount} />
        </CurrencyProvider>
      </MemoryRouter>,
    );

    expect(screen.getByRole("status")).toHaveTextContent(label);
  });
});

describe("exploreCurrent", () => {
  it.each([
    ["/manufacturers/", "/manufacturers", "page"],
    ["/manufacturers/signify", "/manufacturers", "location"],
    ["/profiles/signify/lca001", "/", "location"],
    ["/contributors/bram", "/contribute", undefined],
    ["/contributors/bram", "/contributors", "location"],
    ["/style-guide", "/developers", "location"],
    ["/analytics/profiles", "/", undefined],
    ["/compare-extra", "/compare", undefined],
  ] as const)("marks %s for %s", (pathname, path, expected) => {
    expect(exploreCurrent(pathname, path)).toBe(expected);
  });
});
