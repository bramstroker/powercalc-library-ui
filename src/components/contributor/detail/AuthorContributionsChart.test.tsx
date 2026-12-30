import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { AuthorContributionsChart } from "./AuthorContributionsChart";

describe("AuthorContributionsChart", () => {
  afterEach(cleanup);

  it("counts profiles per UTC month and distinguishes empty months from dates outside the range", () => {
    render(
      <AuthorContributionsChart
        dates={["2025-03-01T00:10:00+01:00", "2025-02-20", "2025-04-02"].map((d) => new Date(d))}
      />,
    );
    const heatmap = within(screen.getByRole("table", { name: "Profiles added per month" }));
    expect(heatmap.getByRole("cell", { name: "February 2025 · 2 profiles" })).toHaveTextContent(
      "2",
    );
    expect(heatmap.getByRole("cell", { name: "March 2025 · 0 profiles" })).toBeEmptyDOMElement();
    expect(heatmap.getByRole("cell", { name: "April 2025 · 1 profile" })).toHaveTextContent("1");
    expect(heatmap.queryByRole("cell", { name: /January 2025/ })).not.toBeInTheDocument();
  });

  it("keeps years without contributions in the calendar", () => {
    render(<AuthorContributionsChart dates={[new Date("2025-01-02"), new Date("2023-12-30")]} />);
    expect(screen.getAllByRole("rowheader").map((row) => row.textContent)).toEqual([
      "2023",
      "2024",
      "2025",
    ]);
    expect(screen.getAllByRole("cell", { name: /2024 · 0 profiles/ })).toHaveLength(12);
  });

  it("shows a milestone when all contributions fall in a single month", () => {
    render(<AuthorContributionsChart dates={[new Date("2025-01-15"), new Date("2025-01-20")]} />);
    expect(screen.getByText("2 profiles in January 2025")).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("hides itself without any contribution", () => {
    const { container } = render(<AuthorContributionsChart dates={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
