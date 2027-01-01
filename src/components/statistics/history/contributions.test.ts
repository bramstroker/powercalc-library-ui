import { describe, expect, it } from "vitest";

import { contributionSeries, credits } from "./contributions";
const profile = (day: string, ...handles: string[]) => ({
  createdAt: new Date(day),
  authors: handles.map((githubUsername) => ({ name: githubUsername, githubUsername })),
});
describe("profile contributions", () => {
  const today = new Date("2027-01-01");
  it("clips both weeks at UTC year boundaries and counts each profile once", () => {
    const entries = [
      profile("2025-12-31"),
      profile("2026-01-01", "@Lisa", "lisa", "Jo"),
      profile("2026-12-31T23:59:59Z", "LISA"),
      profile("2026-12-31"),
      profile("2027-01-01"),
      profile("invalid"),
    ];
    const data = contributionSeries(entries, today, "2026", "week");
    expect(data.entries).toHaveLength(3);
    expect(data.buckets.get("2025-12-29")).toHaveLength(1);
    expect(data.buckets.get("2026-12-28")).toHaveLength(2);
    expect([...data.buckets.values()].flat()).toEqual(data.entries);
    expect(credits(data.entries)).toEqual({
      authors: [
        { name: "Lisa", count: 2 },
        { name: "Jo", count: 1 },
      ],
      shared: 1,
      uncredited: 1,
    });
  });
  it("keeps the final Monday when the earliest timestamp is after midnight", () => {
    const data = contributionSeries(
      [profile("2026-12-31T11:00:00Z"), profile("2027-01-04"), profile("2027-01-05")],
      new Date("2027-01-04"),
      "all",
      "week",
    );
    expect(data.buckets.get("2027-01-04")).toHaveLength(1);
    expect(data.entries).toHaveLength(2);
  });
  it("includes empty months and excludes today from the last 90 complete days", () => {
    const data = contributionSeries(
      [profile("2026-10-02"), profile("2026-10-03"), profile("2027-01-01")],
      today,
      "90d",
      "month",
    );
    expect(data.from).toBe("2026-10-03");
    expect(data.to).toBe("2026-12-31");
    expect([...data.buckets.values()].map((ps) => ps.length)).toEqual([1, 0, 0]);
  });
});
