import { describe, expect, it } from "vitest";

import type { PowerProfile } from "../../types/PowerProfile";

import { LIBRARY_DATA_GRID_COLUMNS } from "./grid/libraryDataGridColumns";
import { librarySortModel, librarySortColumns, sortLibraryRows } from "./librarySort";

describe("library ordering", () => {
  it("supports exactly the sortable desktop columns on every viewport", () => {
    const sortable = LIBRARY_DATA_GRID_COLUMNS.filter((column) => column.sortable !== false);
    expect(Object.keys(librarySortColumns).sort()).toEqual(
      sortable.map(({ field }) => field).sort(),
    );
  });

  it("ignores unsupported fields, invalid directions and unavailable analytics", () => {
    expect(librarySortModel("aliases", "asc", true)).toEqual([]);
    expect(librarySortModel("constructor", "desc", true)).toEqual([]);
    expect(librarySortModel("name", "unexpected", true)).toEqual([]);
    expect(librarySortModel("installationCount", "desc", false)).toEqual([]);
  });

  it("orders numbers, dates and nested values without reordering the source or ties", () => {
    const a = {
      maxPower: 11,
      createdAt: new Date(2023, 0),
      manufacturer: { fullName: "B" },
    } as PowerProfile;
    const b = {
      maxPower: 2,
      createdAt: new Date(2024, 0),
      manufacturer: { fullName: "A" },
    } as PowerProfile;
    const c = {
      maxPower: null,
      createdAt: new Date(2022, 0),
      manufacturer: { fullName: "B" },
    } as PowerProfile;
    const rows = [a, b, c];
    const sorted = (field: string, direction: string) =>
      sortLibraryRows(rows, librarySortModel(field, direction, true));
    expect(sorted("maxPower", "asc")).toEqual([c, b, a]);
    expect(sorted("maxPower", "desc")).toEqual([a, b, c]);
    expect(sorted("createdAt", "desc")).toEqual([b, a, c]);
    expect(sorted("manufacturer", "asc")).toEqual([b, a, c]);
    expect(rows).toEqual([a, b, c]);
  });
});
