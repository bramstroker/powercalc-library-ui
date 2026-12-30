import { QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { LibraryChangesPage } from "../../../api/library.api";
import { libraryQuery, type LibraryData } from "../../../queries/library.query";
import { queryClient } from "../../../queryClient";
import type { PowerProfile } from "../../../types/PowerProfile";

import { WhatsNew } from "./WhatsNew";

vi.mock("../../../context/LibraryContext", () => ({
  useLibrary: () => queryClient.getQueryData(libraryQuery().queryKey),
}));

const page: LibraryChangesPage = {
  items: [
    {
      id: "github-pr:42",
      occurred_at: "2026-09-02T10:00:00Z",
      summary: "Update two profiles",
      changes: [
        {
          type: "profile_added",
          profile: {
            manufacturer: { dir_name: "signify", full_name: "Signify" },
            id: "LCA001",
            name: "Hue White and Color Ambiance A60",
            device_type: "light",
          },
          changed_fields: ["model.json"],
        },
        {
          type: "measurement_updated",
          profile: {
            manufacturer: { dir_name: "ikea", full_name: "IKEA" },
            id: "LED1836G9",
          },
          changed_fields: ["measurements.color_temp", "standby_power", "unknown_field"],
        },
        {
          type: "profile_corrected",
          profile: {
            manufacturer: { dir_name: "sonoff", full_name: "Sonoff" },
            id: "S31",
            name: "Smart Plug",
            device_type: "smart_switch",
          },
          changed_fields: ["model.json"],
        },
        {
          type: "profile_added",
          profile: {
            manufacturer: { dir_name: "dreame", full_name: "dreame" },
            id: "x50-ultra",
          },
          changed_fields: ["model.json"],
        },
      ],
      authors: [{ name: "Contributor", github: "contributor" }],
      source: {
        repository: "bramstroker/homeassistant-powercalc",
        branch: "master",
        pull_request_number: 42,
        pull_request_url: "https://github.com/bramstroker/homeassistant-powercalc/pull/42",
      },
    },
  ],
  next_cursor: "older-page",
};

describe("WhatsNew", () => {
  afterEach(() => queryClient.clear());

  it("shows only supported profile change types", () => {
    const currentProfile = {
      manufacturer: { dirName: "dreame", fullName: "Dreame", aliases: [] },
      modelId: "RLX85CE-5",
      legacyIds: ["x50-ultra"],
      name: "X50 Ultra Complete",
      deviceType: "vacuum_robot",
    } as unknown as PowerProfile;
    queryClient.setQueryData(libraryQuery().queryKey, {
      powerProfilesBySlugKey: new Map([
        ["dreame/rlx85ce-5", currentProfile],
        ["dreame/x50-ultra", currentProfile],
      ]),
    } as LibraryData);

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <WhatsNew initialPage={page} />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(screen.getAllByText("New profile")).toHaveLength(2);
    expect(screen.getByText("Measurements updated")).toBeInTheDocument();
    expect(screen.getByText("Color temperature readings · Standby power")).toBeVisible();
    expect(screen.queryByText(/unknown_field/)).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Signify LCA001" })).toHaveAttribute(
      "href",
      "/profiles/signify/lca001",
    );
    expect(screen.queryByText("Sonoff S31")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Pull request #42/ })).toHaveAttribute(
      "href",
      "https://github.com/bramstroker/homeassistant-powercalc/pull/42",
    );
    expect(screen.getByRole("link", { name: "Contributor" })).toHaveAttribute(
      "href",
      "/contributors/contributor",
    );
    expect(screen.getByRole("link", { name: "Dreame RLX85CE-5" })).toHaveAttribute(
      "href",
      "/profiles/dreame/rlx85ce-5",
    );
    expect(screen.getByText("X50 Ultra Complete · Vacuum Robot")).toBeInTheDocument();
    expect(screen.queryByText(/x50-ultra/i)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Load older changes" })).toBeVisible();
  });

  it("filters added profiles and updated measurements", () => {
    queryClient.setQueryData(libraryQuery().queryKey, {
      powerProfilesBySlugKey: new Map(),
    } as LibraryData);

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <WhatsNew initialPage={page} />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Added profiles" }));
    expect(screen.getAllByText("New profile")).toHaveLength(2);
    expect(screen.queryByText("Measurements updated")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Added profiles" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    fireEvent.click(screen.getByRole("button", { name: "Updated measurements" }));
    expect(screen.queryByText("New profile")).not.toBeInTheDocument();
    expect(screen.getByText("Measurements updated")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "IKEA LED1836G9" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Signify LCA001" })).not.toBeInTheDocument();
  });

  it("restores a filter from the URL", () => {
    queryClient.setQueryData(libraryQuery().queryKey, {
      powerProfilesBySlugKey: new Map(),
    } as LibraryData);

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={["/whats-new?type=measurement_updated"]}>
          <WhatsNew initialPage={page} />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(screen.queryByText("New profile")).not.toBeInTheDocument();
    expect(screen.getByText("Measurements updated")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Updated measurements" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("summarizes mixed batches using only supported changes and respects the filter", () => {
    queryClient.setQueryData(libraryQuery().queryKey, {
      powerProfilesBySlugKey: new Map(),
    } as LibraryData);
    const mixedBatch: LibraryChangesPage = {
      ...page,
      items: [
        {
          ...page.items[0],
          changes: [
            ...page.items[0].changes,
            ...Array.from({ length: 5 }, (_, index) => ({
              ...page.items[0].changes[1],
              profile: { ...page.items[0].changes[1].profile, id: `BATCH${index}` },
            })),
          ],
        },
      ],
    };
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <WhatsNew initialPage={mixedBatch} />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(
      screen.getByText("2 new profiles · Measurements updated for 6 profiles"),
    ).toBeInTheDocument();
    expect(screen.queryByText("Sonoff S31")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Updated measurements" }));
    expect(screen.getByText("Measurements updated for 6 profiles")).toBeInTheDocument();
    expect(screen.queryByText(/2 new profiles/)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Added profiles" }));
    expect(document.querySelector("details")).toBeNull();
    expect(screen.queryByText(/Color temperature readings/)).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Signify LCA001" })).toBeVisible();
  });

  it("renders an untrusted pull request URL as plain text", () => {
    queryClient.setQueryData(libraryQuery().queryKey, {
      powerProfilesBySlugKey: new Map(),
    } as LibraryData);

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <WhatsNew
            initialPage={{
              ...page,
              items: [
                {
                  ...page.items[0],
                  source: {
                    ...page.items[0].source,
                    pull_request_url: "https://attacker.example/fake-pull-request",
                  },
                },
              ],
            }}
          />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(screen.getByTestId("whats-new-pull-request")).toHaveTextContent("Pull request #42");
    expect(screen.queryByRole("link", { name: /Pull request #42/ })).not.toBeInTheDocument();
  });
});
