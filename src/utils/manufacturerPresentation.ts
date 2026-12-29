import type { Manufacturer, ProfileSummary } from "../types/PowerProfile";

import { humanizeIdentifier } from "./profilePresentation";
import { slugifyPathSegment } from "./urlSlugs.mjs";

const listFormat = new Intl.ListFormat("en-US", { style: "long", type: "conjunction" });

const deviceTypeCoverageLabel = (deviceType: string) => {
  const label = humanizeIdentifier(deviceType).toLocaleLowerCase("en-US");

  if (deviceType === "generic_iot") return "generic IoT devices";
  if (deviceType === "heating") return "heating devices";
  if (deviceType === "network") return "network devices";
  if (deviceType === "ups") return "UPS devices";
  if (label.endsWith("box") || label.endsWith("switch")) return `${label}es`;

  return `${label}s`;
};

export const manufacturerLibraryIntroduction = (
  manufacturer: Manufacturer,
  profiles: ProfileSummary[],
) => {
  const brand = manufacturer.fullName;
  if (!profiles.length) return `No power profiles for ${brand} have been contributed yet.`;
  if (profiles.length === 1) {
    const { modelId } = profiles[0];
    const includesBrand = `${slugifyPathSegment(modelId)}-`.startsWith(
      `${slugifyPathSegment(brand)}-`,
    );
    const product = includesBrand ? modelId : `${brand} ${modelId}`;
    return `Find the ${product} power profile to estimate energy use in Home Assistant.`;
  }

  const deviceTypes = [
    ...new Set(profiles.map((profile) => deviceTypeCoverageLabel(profile.deviceType))),
  ].sort((a, b) => a.localeCompare(b));
  const coverage =
    deviceTypes.length > 3
      ? `across ${deviceTypes.length} device types`
      : `for ${listFormat.format(deviceTypes)}`;

  return `Explore ${profiles.length} ${brand} power profiles ${coverage} to estimate energy use in Home Assistant.`;
};

export const manufacturerPageTitle = (manufacturer: Manufacturer, profiles: ProfileSummary[]) => {
  // Use familiar retail names where the actual collection covers those product lines.
  if (
    manufacturer.dirName === "signify" &&
    profiles.some(({ name }) => /^(?:Philips )?Hue\b/i.test(name))
  )
    return "Philips Hue power consumption by model (Signify)";
  if (
    manufacturer.dirName === "ikea" &&
    profiles.some(({ name }) => /\btr[åa]dfri\b/i.test(name)) &&
    profiles.some(({ name }) => /\bkajplats\b/i.test(name))
  )
    return "IKEA TRÅDFRI and KAJPLATS power consumption";

  return `${manufacturer.fullName} power consumption${profiles.length > 1 ? " by model" : ""}`;
};
