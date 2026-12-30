import { Box, Link, Stack, Typography } from "@mui/material";
import { Link as RouterLink } from "react-router";

import { comparisons } from "../../config/comparisons.mjs";
import type { ProfileCategoryConfig } from "../../config/profileCategories";
import { studies } from "../../config/research.mjs";
import type { BreadcrumbItem } from "../../seo/breadcrumbs";
import { DeviceType } from "../../types/DeviceType";
import type { ComparisonGroup } from "../../utils/energy";
import { MobileDetails } from "../shared/MobileDetails";
import { PageBreadcrumbs } from "../shared/PageBreadcrumbs";

import { CategoryProfiles, type CategoryProfile } from "./CategoryProfiles";

const comparisonGroups: Record<string, ComparisonGroup[]> = {
  [DeviceType.LIGHT]: [
    "smart-bulbs",
    "smart-led-strips",
    "philips-hue",
    "ikea-vs-hue",
    "wifi-vs-zigbee-bulbs",
  ],
  [DeviceType.SMART_SWITCH]: ["smart-plugs", "zigbee-vs-wifi"],
  [DeviceType.SMART_SPEAKER]: ["echo-vs-nest", "sonos-speakers", "soundbars"],
  [DeviceType.NETWORK]: ["network-devices"],
  [DeviceType.VACUUM_ROBOT]: ["robot-vacuums"],
};

export const ProfileCategory = ({
  config,
  value,
  profiles,
}: {
  config: ProfileCategoryConfig;
  value: string;
  profiles: CategoryProfile[];
}) => {
  const label = config.label(value);
  const groups = comparisonGroups[value];
  const introduction = (
    <Typography color="text.secondary" sx={{ maxWidth: "90ch" }}>
      {config.introduction(value)}
    </Typography>
  );
  const breadcrumbs: BreadcrumbItem[] = [
    { label: "Home", to: "/" },
    { label: config.breadcrumbLabel, to: config.indexPath },
    { label },
  ];

  return (
    <>
      <PageBreadcrumbs items={breadcrumbs} includeStructuredData={false} />

      <Box component="header" sx={{ mb: { xs: 1.5, md: 3 } }}>
        <Typography
          variant="h3"
          component="h1"
          sx={{ fontWeight: 800, fontSize: { xs: "1.8rem", sm: "2.6rem" } }}
          gutterBottom
        >
          {label} power profiles
        </Typography>
        {groups ? (
          <MobileDetails label="Compare & research">
            {introduction}
            <Stack
              component="nav"
              aria-label="Compare power consumption"
              direction="row"
              sx={{
                mt: 1,
                flexWrap: "wrap",
                columnGap: 2,
                rowGap: 1,
                "& a": { py: { xs: 0.5, md: 0 } },
              }}
            >
              <Typography
                component="span"
                sx={{ fontWeight: 600, display: { xs: "none", md: "inline" } }}
              >
                Compare power use
              </Typography>
              {groups.map((group) => (
                <Link component={RouterLink} key={group} to={`/compare/${group}`}>
                  {comparisons[group].label} →
                </Link>
              ))}
              {value === DeviceType.LIGHT && (
                <Link component={RouterLink} to={studies.bulbs.path}>
                  Read the smart bulb study →
                </Link>
              )}
              {value === DeviceType.LIGHT && (
                <Link component={RouterLink} to={studies.ratings.path}>
                  Rated vs measured bulb power →
                </Link>
              )}
              {value === DeviceType.SMART_SPEAKER && (
                <Link component={RouterLink} to={studies.speakers.path}>
                  Read the smart speaker study →
                </Link>
              )}
              {value === DeviceType.SMART_SWITCH && (
                <Link component={RouterLink} to={studies.plugs.path}>
                  Read the smart plug study →
                </Link>
              )}
            </Stack>
          </MobileDetails>
        ) : (
          introduction
        )}
      </Box>

      <CategoryProfiles profiles={profiles} />
    </>
  );
};
