import { expect, it } from "vitest";

import type { PowerProfile } from "../types/PowerProfile";

import { comparisonKey, comparisonUrl, resolveSelection } from "./comparisonSelection";

it("shares at most four distinct current profile IDs in selection order", () => {
  const devices = ["Lämp / B", "灯", "C", "D", "E"].map(
    (modelId) => ({ manufacturer: { dirName: "My brand" }, modelId }) as PowerProfile,
  );
  const index = new Map(devices.map((device) => [comparisonKey(device), device]));
  index.set("my-brand/old-id", devices[0]);
  const { profiles, skipped } = resolveSelection(
    "missing,my-brand/old-id," + devices.map(comparisonKey).join(","),
    index,
  );
  expect(skipped).toBe(3);
  expect(profiles).toEqual(devices.slice(0, 4));
  const params = new URL(comparisonUrl(profiles, 2.5, true), "https://example.org").searchParams;
  expect(params.get("compare")).toBe("my-brand/lamp-b,my-brand/灯,my-brand/c,my-brand/d");
  expect(resolveSelection(params.get("compare"), index)).toEqual({ profiles, skipped: 0 });
  expect(params.get("hours")).toBe("2.5");
  expect(params.get("differences")).toBe("1");
});
