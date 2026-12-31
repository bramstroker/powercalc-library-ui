import { expect, it } from "vitest";

import { rankedLanguages, rankedVersions } from "./breakdowns";

it("ranks after grouping stable versions and keeps prereleases separate", () => {
  const rows = ["v1.28.1", "v1.28.2", "v1.28.3-beta.1", "v1.27.0"].map((version, i) => ({
    version,
    installation_count: i === 3 ? 15 : 10,
    percentage: i === 3 ? 15 : 10,
  }));
  expect(rankedVersions(rows, false, 100)).toEqual([
    { version: "1.28", installation_count: 20, percentage: 20 },
    { version: "1.27", installation_count: 15, percentage: 15 },
    rows[2],
  ]);
  expect(rankedVersions(rows, true, 100)).toHaveLength(4);
  expect(rows[0].installation_count).toBe(10);
});

it("calculates combined shares before rounding the patch percentages", () => {
  const versions = ["1.28.1", "1.28.2", "1.27.0"].map((version) => ({
    version,
    installation_count: 1,
    percentage: 33.33,
  }));
  expect(rankedVersions(versions, false, 3)[0].percentage).toBeCloseTo(66.67);
});

it("combines language variants on demand and keeps unknown codes visible", () => {
  const rows = ["en", "en_GB", "bad code"].map((language_code) => ({
    language_code,
    installation_count: 12,
    percentage: 3,
  }));
  expect(rankedLanguages(rows, true)).toEqual([
    { id: "English", label: "English", count: 24, percentage: 6 },
    { id: "bad code", label: "bad code", count: 12, percentage: 3 },
  ]);
  expect(rankedLanguages(rows, false)).toHaveLength(3);
});
