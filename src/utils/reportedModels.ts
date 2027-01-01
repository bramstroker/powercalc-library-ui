import type { MissingProfile } from "../api/analytics.api";
import type { LibraryJson } from "../api/library.api";

import { compactSearchText } from "./searchText";
import { profilePath } from "./urlSlugs.mjs";

export type ReportedModel = Pick<MissingProfile, "manufacturer" | "model">;

export const contributionPath = ({ manufacturer, model }: ReportedModel) =>
  "/contribute?" + new URLSearchParams({ manufacturer, model });

const lower = (value: string) => value.trim().toLowerCase();

// A punctuation difference is a lead for a contributor, never proof that two
// devices share measurements. Only literal IDs and declared aliases count as exact.
export const findReportedModel = (library: LibraryJson, report: ReportedModel) => {
  const manufacturer = lower(report.manufacturer);
  const model = lower(report.model);
  const brandKey = compactSearchText(manufacturer);
  // Include split model numbers and trailing IDs as review candidates.
  const trailing = model.match(/\(([^()]+)\)$/u)?.[1];
  const modelKeys = new Set(
    [model, ...model.split("/"), trailing ?? ""].map(compactSearchText).filter(Boolean),
  );
  return library.manufacturers.flatMap((brand) => {
    const names = [brand.dir_name, ...(brand.aliases ?? [])];
    const knownBrand = names.some((name) => lower(name) === manufacturer);
    if (
      !knownBrand &&
      (!brandKey ||
        ![...names, brand.full_name].some((name) => compactSearchText(name) === brandKey))
    )
      return [];
    return (brand.models ?? []).flatMap((device) => {
      const ids = [device.id, ...(device.aliases ?? []), ...(device.legacy_ids ?? [])];
      const exact = knownBrand && ids.some((id) => lower(id) === model);
      if (!exact && !ids.some((id) => modelKeys.has(compactSearchText(id)))) return [];
      return [
        {
          path: profilePath(brand.dir_name, device.id),
          label: brand.full_name + " " + device.id,
          name: device.name,
          exact,
        },
      ];
    });
  });
};
