import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import type { CountryStats } from "../../../api/analytics.api";

import { TopCountriesList } from "./TopCountriesList";

afterEach(cleanup);

describe("TopCountriesList", () => {
  it("does not attribute missing data to other countries", () => {
    render(<TopCountriesList data={[]} limit={10} />);
    expect(screen.getByText("No country data available.")).toBeVisible();
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "View all" })).not.toBeInTheDocument();
  });

  it("only groups countries outside the top list into Other", () => {
    render(
      <TopCountriesList
        data={[
          { country_code: "de", installation_count: 21, percentage: 21 },
          { country_code: "nl", installation_count: 60, percentage: 60 },
          { country_code: "be", installation_count: 9, percentage: 9 },
        ]}
        limit={1}
      />,
    );
    expect(
      screen.getByRole("progressbar", { name: "Other share of installations" }),
    ).toHaveAttribute("aria-valuenow", "30");
    expect(screen.getByText("30")).toBeVisible();
  });

  it("loads country flags lazily at low priority", () => {
    const data: CountryStats[] = [
      {
        country_code: "nl",
        installation_count: 12,
        percentage: 60,
      },
      {
        country_code: "de",
        installation_count: 8,
        percentage: 40,
      },
    ];

    const { container } = render(<TopCountriesList data={data} limit={2} />);
    const flags = container.querySelectorAll("img");

    expect(
      screen.getByRole("progressbar", { name: "Netherlands share of installations" }),
    ).toHaveAttribute("aria-valuenow", "60");
    expect(flags).toHaveLength(2);
    for (const flag of flags) {
      expect(flag).toHaveAttribute("loading", "lazy");
      expect(flag).toHaveAttribute("decoding", "async");
      expect(flag).toHaveAttribute("fetchpriority", "low");
    }

    fireEvent.click(screen.getByRole("button", { name: "View all" }));

    const dialogFlags = screen.getByRole("dialog").querySelectorAll("img");
    expect(dialogFlags).toHaveLength(2);
    for (const flag of dialogFlags) {
      expect(flag).toHaveAttribute("loading", "lazy");
      expect(flag).toHaveAttribute("decoding", "async");
      expect(flag).toHaveAttribute("fetchpriority", "low");
    }
  });
});
