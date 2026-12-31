import { describe, expect, it } from "vitest";

import { profileSelection, rankProfiles, sensorsPerInstallation } from "./profileRanks";

const rows = [
  { manufacturer: "example", model: "B", count: 600, installation_count: 100, percentage: 5 },
  { manufacturer: "example", model: "A", count: 601, installation_count: 550, percentage: 27.5 },
  { manufacturer: "example", model: "C", count: 900, installation_count: 400, percentage: 20 },
  { manufacturer: "example", model: "D", count: 999, installation_count: 1, percentage: 0.05 },
];
describe("profile rankings", () => {
  it("uses the selected metric and an inclusive minimum without changing the table", () => {
    expect(rankProfiles(rows, "installations", 100)[0].row.model).toBe("A");
    expect(rankProfiles(rows, "sensors", 100)[0].row.model).toBe("C");
    expect(rankProfiles(rows, "average", 100)[0]).toEqual({ row: rows[0], value: 6 });
    expect(rankProfiles(rows, "average", 1)[0].row.model).toBe("D");
    expect(rows.map((r) => r.model)).toEqual(["B", "A", "C", "D"]);
  });
  it("keeps an unknown average distinct from zero and falls back on invalid URL values", () => {
    expect(sensorsPerInstallation({ ...rows[0], installation_count: 0 })).toBeNull();
    expect(sensorsPerInstallation({ ...rows[0], count: 0 })).toBe(0);
    expect(profileSelection(new URLSearchParams("rank=constructor&min=-1"))).toEqual({
      metric: "installations",
      minimum: 100,
    });
  });
});
