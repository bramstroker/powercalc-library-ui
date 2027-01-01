import { describe, expect, it } from "vitest";

import type { LibraryJson } from "../api/library.api";
import { CalculationStrategy } from "../types/CalculationStrategy";

import { findReportedModel } from "./reportedModels";

const light = {
  id: "LCA001",
  name: "Hue",
  aliases: ["LWB010"],
  legacy_ids: ["Old bulb"],
  device_type: "light",
  updated_at: "",
  created_at: "",
  description: null,
  measure_device: "",
  measure_method: "",
  measure_description: null,
  calculation_strategy: CalculationStrategy.LUT,
  sub_profile_count: 0,
};
const brand = {
  full_name: "Signify Lighting",
  dir_name: "signify",
  aliases: ["Philips"],
  models: [light],
};
const library: LibraryJson = { manufacturers: [brand] };

describe("reported model matches", () => {
  it.each(["lCa001", "LWB010", "old bulb"])(
    "recognizes declared identifier %s under a manufacturer alias",
    (model) => {
      expect(findReportedModel(library, { manufacturer: "philips", model })).toMatchObject([
        { path: "/profiles/signify/lca001", exact: true },
      ]);
    },
  );
  it.each(["lwb-010", "lamp (LWB010)", "LCA001/Other"])("only suggests %s for review", (model) => {
    expect(findReportedModel(library, { manufacturer: "Signify", model })).toMatchObject([
      { exact: false },
    ]);
  });
  it("does not equate unknown brands, similar numbers, or retail names with exact IDs", () => {
    expect(findReportedModel(library, { manufacturer: "Other", model: "LWB010" })).toEqual([]);
    expect(findReportedModel(library, { manufacturer: "Signify", model: "LWB011" })).toEqual([]);
    expect(
      findReportedModel(library, { manufacturer: "Signify Lighting", model: "LCA001" }),
    ).toMatchObject([{ exact: false }]);
  });
  it("retains ambiguous IDs so that no match is silently chosen", () => {
    const models = [light, { ...light, id: "LCA002" }];
    expect(
      findReportedModel(
        { manufacturers: [{ ...brand, models }] },
        { manufacturer: "Signify", model: "LWB010" },
      ),
    ).toMatchObject([{ exact: true }, { exact: true }]);
  });
});
