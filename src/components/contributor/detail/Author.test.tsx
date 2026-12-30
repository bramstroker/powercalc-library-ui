import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CalculationStrategy } from "../../../types/CalculationStrategy";
import { DeviceType } from "../../../types/DeviceType";
import type {
  Author as AuthorDetails,
  Manufacturer,
  ProfileSummary,
} from "../../../types/PowerProfile";

import { Author } from "./Author";

const alice: AuthorDetails = { name: "Alice Example", githubUsername: "alice" };
const signify: Manufacturer = {
  dirName: "signify",
  fullName: "Signify",
  aliases: [],
};
const ikea: Manufacturer = { dirName: "ikea", fullName: "IKEA", aliases: [] };

const profile = ({
  manufacturer,
  modelId,
  name,
  deviceType,
  createdAt,
  installations,
  devices,
}: {
  manufacturer: Manufacturer;
  modelId: string;
  name: string;
  deviceType: DeviceType;
  createdAt: string;
  installations: number;
  devices: number;
}): ProfileSummary => ({
  manufacturer,
  modelId,
  aliases: [],
  name,
  deviceType,
  createdAt: new Date(createdAt),
  calculationStrategy:
    deviceType === DeviceType.LIGHT ? CalculationStrategy.LUT : CalculationStrategy.FIXED,
  standbyPower: 0.4,
  maxPower: deviceType === DeviceType.LIGHT ? 9 : null,
  usageStats: {
    installationCount: installations,
    deviceCount: devices,
    percentage: 0,
  },
});

const aliceProfiles = [
  profile({
    manufacturer: signify,
    modelId: "P1",
    name: "Popular light",
    deviceType: DeviceType.LIGHT,
    createdAt: "2022-01-10",
    installations: 50,
    devices: 25,
  }),
  profile({
    manufacturer: ikea,
    modelId: "P2",
    name: "Smart plug",
    deviceType: DeviceType.SMART_SWITCH,
    createdAt: "2023-02-10",
    installations: 5,
    devices: 8,
  }),
  profile({
    manufacturer: signify,
    modelId: "P3",
    name: "Newest light",
    deviceType: DeviceType.LIGHT,
    createdAt: "2024-03-10",
    installations: 20,
    devices: 40,
  }),
];

vi.mock("../../../hooks/usePageMeta", () => ({
  usePageMeta: vi.fn(),
}));

let currentSearch = "";

const LocationProbe = () => {
  currentSearch = useLocation().search;
  return null;
};

const renderPage = (path = "/contributors/alice", profiles = aliceProfiles) => {
  currentSearch = "";
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route
          path="/contributors/:authorName"
          element={
            <>
              <Author
                authorDetails={path.endsWith("/unknown") ? undefined : alice}
                authorProfiles={path.endsWith("/unknown") ? [] : profiles}
                authorRank={path.endsWith("/unknown") ? null : { rank: 1, total: 2 }}
              />
              <LocationProbe />
            </>
          }
        />
      </Routes>
    </MemoryRouter>,
  );
};

const profileModels = () =>
  within(screen.getByTestId("author-profile-list"))
    .getAllByRole("link")
    .map((link) => link.textContent);

describe("Author", () => {
  afterEach(cleanup);

  it("renders contributor identity, impact, breakdowns and human-readable labels", () => {
    renderPage();

    expect(screen.getByRole("heading", { name: "Alice Example", level: 1 })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "@alice" })).toHaveAttribute(
      "href",
      "https://github.com/alice",
    );
    expect(screen.getByText(/Since 2022/)).toBeInTheDocument();
    const impact = within(screen.getByRole("region", { name: "Community impact" }));
    expect(impact.getByText("73")).toBeInTheDocument();
    expect(impact.getByText("reported sensors")).toBeInTheDocument();
    expect(impact.getByText("75")).toBeInTheDocument();
    expect(impact.getByText("profile installations")).toBeInTheDocument();
    expect(screen.getAllByText("Smart Switch").length).toBeGreaterThan(0);
    expect(screen.getByText("#1 of 2")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View contributed profiles" })).toHaveAttribute(
      "href",
      "#contributed-profiles",
    );
    expect(document.getElementById("contributed-profiles")).toContainElement(
      screen.getByTestId("author-profile-list"),
    );
    expect(screen.getByText("3 profiles")).toBeInTheDocument();
    expect(screen.getByText("2 manufacturers")).toBeInTheDocument();
    expect(screen.getByText("2 device types")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open in library" })).toHaveAttribute(
      "href",
      "/?author=alice",
    );

    fireEvent.click(impact.getByRole("button", { name: "How usage is counted" }));
    expect(impact.getByText(/once for each contributed profile/)).toBeInTheDocument();
    const details = screen.getByRole("button", { name: "Details by device type and manufacturer" });
    expect(details).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(details);
    expect(screen.getByRole("progressbar", { name: "Light contribution share" })).toHaveAttribute(
      "aria-valuetext",
      "2 of 3 contributed profiles",
    );
    expect(
      screen.getByRole("progressbar", {
        name: "Signify contribution share",
      }),
    ).toHaveAttribute("aria-valuetext", "2 of 3 contributed profiles");
    fireEvent.click(details);
    expect(screen.queryByRole("heading", { name: "Top manufacturers" })).not.toBeInTheDocument();
  });

  it("sorts profile cards by popularity and newest date", () => {
    renderPage();

    expect(profileModels()).toEqual([
      expect.stringContaining("P1"),
      expect.stringContaining("P3"),
      expect.stringContaining("P2"),
    ]);

    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Sort by" }));
    fireEvent.click(screen.getByRole("option", { name: "Newest" }));

    expect(profileModels()).toEqual([
      expect.stringContaining("P3"),
      expect.stringContaining("P2"),
      expect.stringContaining("P1"),
    ]);
  });

  it("keeps the profile sort in the URL", () => {
    renderPage();

    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Sort by" }));
    fireEvent.click(screen.getByRole("option", { name: "Newest" }));
    expect(currentSearch).toContain("sort=newest");

    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Sort by" }));
    fireEvent.click(screen.getByRole("option", { name: "Popular" }));
    expect(currentSearch).not.toContain("sort=");
  });

  it("restores the profile sort from the URL", () => {
    renderPage("/contributors/alice?sort=name");

    expect(profileModels()).toEqual([
      expect.stringContaining("P3"),
      expect.stringContaining("P1"),
      expect.stringContaining("P2"),
    ]);
  });

  it("drops the distribution panels, sort and rank for a single contribution", () => {
    renderPage("/contributors/alice", [aliceProfiles[0]]);

    expect(screen.getByText("1 profile")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Profile" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Profile usage" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Back to profiles" })).not.toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(screen.getByText("1 manufacturer")).toBeInTheDocument();
    expect(screen.getByText("1 device type")).toBeInTheDocument();

    // One profile has no distribution: both breakdowns would be a single bar at 100%.
    expect(screen.queryByRole("heading", { name: "Device mix" })).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Top manufacturers" })).not.toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: "Sort by" })).not.toBeInTheDocument();
    // Rank is a mass tie among everyone holding a single profile.
    expect(screen.queryByText(/#1 of 2/)).not.toBeInTheDocument();
  });

  it("filters only the list, retaining the contributor totals and sort when clearing", () => {
    renderPage("/contributors/alice?q=ikea&sort=name");
    expect(profileModels()).toEqual([expect.stringContaining("P2")]);
    expect(screen.getByText("3 profiles")).toBeInTheDocument();
    expect(screen.getByText("1 matching profile")).toBeInTheDocument();
    fireEvent.change(screen.getByRole("textbox", { name: "Search profiles" }), {
      target: { value: "impossibleabc" },
    });
    expect(screen.getByText("No profiles found")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Clear search and filters" }));
    expect(currentSearch).toBe("?sort=name");
    expect(profileModels()).toHaveLength(3);
  });

  it("does not report zero usage when analytics are missing", () => {
    renderPage(
      "/contributors/alice",
      aliceProfiles.map((profile) => ({
        ...profile,
        usageStats: { ...profile.usageStats, available: false },
      })),
    );
    expect(screen.getByText("Usage statistics unavailable")).toBeInTheDocument();
    expect(screen.queryByText("reported sensors")).not.toBeInTheDocument();
  });

  it("shows a proper not-found state for an unknown contributor", () => {
    renderPage("/contributors/unknown");

    expect(screen.getByRole("heading", { name: "Contributor not found" })).toBeInTheDocument();
    expect(screen.queryByTestId("author-profile-list")).not.toBeInTheDocument();
  });
});
