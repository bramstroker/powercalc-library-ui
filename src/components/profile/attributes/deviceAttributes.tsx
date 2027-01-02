import { Tooltip } from "@mui/material";
import Link from "@mui/material/Link";
import { Link as RouterLink } from "react-router";

import type { PowerProfile } from "../../../types/PowerProfile";
import { getFacetValues } from "../../../utils/libraryFiltering";
import { humanizeIdentifier, scopeLabel } from "../../../utils/profilePresentation";
import { manufacturerPath, profilePath } from "../../../utils/urlSlugs.mjs";
import { ValueChips } from "../AliasChips";

import type { ProfileAttribute } from "./types";

export const createDeviceAttributes = (profile: PowerProfile): ProfileAttribute[] => [
  {
    label: "Manufacturer",
    value: profile.manufacturer.fullName,
    group: "device",
    render: () => (
      <Tooltip title="View this manufacturer's profiles" describeChild arrow placement="top">
        <Link
          component={RouterLink}
          to={manufacturerPath(profile.manufacturer.dirName)}
          prefetch="intent"
          underline="always"
          color="primary"
          sx={{ textDecorationStyle: "dotted" }}
        >
          {profile.manufacturer.fullName}
        </Link>
      </Tooltip>
    ),
  },
  {
    label: "Discovery",
    value: getFacetValues(profile, "discovery")[0],
    filterKey: "discovery",
    display: (value) =>
      value === "manual"
        ? "Not available (manual setup only)"
        : `Automatic, by ${profile.discoveryBy?.replace("_", " ") ?? "entity"}`,
    group: "device",
  },
  {
    label: "Device type",
    value: profile.deviceType,
    group: "device",
    filterKey: "deviceType",
    display: humanizeIdentifier,
  },
  { label: "Name", value: profile.name, group: "device" },
  {
    label: "Socket",
    value: profile.deviceSpecs?.socket,
    group: "device",
    filterKey: "socket",
  },
  {
    label: "Form factor",
    value: profile.deviceSpecs?.formFactor,
    group: "device",
    filterKey: "formFactor",
    display: humanizeIdentifier,
  },
  {
    label: "Power monitoring",
    value: getFacetValues(profile, "powerMonitoring")[0],
    group: "device",
    filterKey: "powerMonitoring",
    display: humanizeIdentifier,
  },
  {
    label: "Built-in power meter (W)",
    value: profile.deviceSpecs?.powerMonitoring
      ? scopeLabel(profile.deviceSpecs.meteringScope?.power)
      : null,
    group: "device",
  },
  {
    label: "Built-in energy counter (kWh)",
    value: profile.deviceSpecs?.powerMonitoring
      ? scopeLabel(profile.deviceSpecs.meteringScope?.energy)
      : null,
    group: "device",
  },
  {
    label: "Meter details",
    value: profile.deviceSpecs?.meteringScope?.notes ?? profile.deviceSpecs?.meteringScope?.url,
    group: "device",
    wide: true,
    render: () => (
      <>
        {profile.deviceSpecs?.meteringScope?.notes}{" "}
        {profile.deviceSpecs?.meteringScope?.url && (
          <Link href={profile.deviceSpecs.meteringScope.url}>Meter documentation</Link>
        )}
      </>
    ),
  },
  {
    label: "Linked profile",
    value: profile.linkedProfile,
    group: "device",
    render: (value) => {
      const [manufacturer, ...modelParts] = String(value).split("/");
      return (
        <Link component={RouterLink} to={profilePath(manufacturer, modelParts.join("/"))}>
          {String(value)}
        </Link>
      );
    },
  },
  { label: "Aliases", wide: true, value: profile.aliases, group: "device" },
  {
    label: "Barcode",
    wide: true,
    value: profile.gtin,
    group: "device",
    render: (value) => (
      <ValueChips
        values={value as string[]}
        singularLabel="barcode"
        pluralLabel="barcodes"
        description="Product barcodes found on this device's packaging."
      />
    ),
  },
];
