import { Stack, Tooltip } from "@mui/material";
import Link from "@mui/material/Link";
import { Link as RouterLink } from "react-router";

import type { PowerProfile } from "../../../types/PowerProfile";
import { humanizeIdentifier } from "../../../utils/profilePresentation";
import { authorPath, manufacturerPath, profilePath } from "../../../utils/urlSlugs.mjs";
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
    label: "Model ID",
    value: profile.modelId,
    group: "device",
    render: () => <span style={{ userSelect: "all" }}>{profile.modelId}</span>,
  },
  {
    label: "Contributors",
    value: profile.authors.map((author) => author.name || author.githubUsername),
    group: "device",
    filterKey: "author",
    render: () => (
      <Stack direction="row" sx={{ flexWrap: "wrap", gap: 0.5 }}>
        {profile.authors.map((author, index) =>
          !author.githubUsername ? (
            <span key={index}>{author.name}</span>
          ) : (
            <Tooltip
              key={author.githubUsername || `${author.name}-${index}`}
              title="View this author's profiles"
              describeChild
              arrow
              placement="top"
            >
              <Link
                component={RouterLink}
                to={authorPath(author.githubUsername)}
                underline="always"
                color="primary"
                sx={{ textDecorationStyle: "dotted" }}
              >
                {author.name || author.githubUsername}
              </Link>
            </Tooltip>
          ),
        )}
      </Stack>
    ),
  },
  {
    label: "Discovery",
    value:
      profile.discoveryBy === "manual"
        ? "Not available (manual setup only)"
        : `Automatic, by ${profile.discoveryBy ?? "entity"}`,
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
    value: profile.deviceSpecs?.powerMonitoring,
    group: "device",
    render: (value) => (value ? "Yes" : "No"),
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
