import GitHubIcon from "@mui/icons-material/GitHub";
import HomeIcon from "@mui/icons-material/Home";
import LanguageIcon from "@mui/icons-material/Language";
import { Box, Button, Link, Paper, Stack, Tooltip, Typography } from "@mui/material";
import { ReactCountryFlag } from "react-country-flag";
import { Link as RouterLink } from "react-router";

import { FLAG_URL } from "../../../config/site";
import type { Manufacturer } from "../../../types/PowerProfile";
import { formatCountryName } from "../../../utils/formatters";
import type { ManufacturerHighlights } from "../../../utils/manufacturerHighlights";
import type { IntroductionPart } from "../../../utils/manufacturerPresentation";
import { InlineHeroStat } from "../../shared/InlineHeroStat";
import { MobileDetails } from "../../shared/MobileDetails";
import { ManufacturerLogo } from "../logo/ManufacturerLogo";

import { ManufacturerAliases } from "./ManufacturerAliases";

export type ManufacturerHeroProps = {
  introduction: IntroductionPart[];
  highlights?: ManufacturerHighlights;
  knownProfileInstallations: number | null;
  manufacturer: Manufacturer;
};

export const ManufacturerHero = ({
  introduction,
  highlights,
  knownProfileInstallations,
  manufacturer,
}: ManufacturerHeroProps) => (
  <Paper
    component="section"
    elevation={0}
    sx={[
      {
        position: "relative",
        overflow: "hidden",
        p: { xs: 1.5, md: 3 },
        mb: { xs: 2, md: 3 },
        border: 1,
        borderColor: "divider",
        borderRadius: 3,
        backgroundImage:
          "radial-gradient(circle at 90% 0%, rgba(121, 134, 203, 0.22), transparent 42%)",
      },
      (theme) =>
        theme.applyStyles("light", {
          backgroundImage:
            "radial-gradient(circle at 90% 0%, rgba(63, 81, 181, 0.13), transparent 42%)",
        }),
    ]}
  >
    <Stack direction="row" sx={{ alignItems: "center", gap: 1.5 }}>
      <ManufacturerLogo manufacturer={manufacturer} size={40} plate />
      <Box sx={{ minWidth: 0 }}>
        <Typography
          variant="h3"
          component="h1"
          sx={{
            fontSize: { xs: "1.75rem", sm: "2.5rem" },
            fontWeight: 800,
            lineHeight: 1.1,
            wordBreak: "break-word",
          }}
        >
          {manufacturer.fullName}
        </Typography>
        {manufacturer.country && (
          <Stack
            direction="row"
            sx={{ mt: 0.5, alignItems: "center", gap: 0.75, color: "text.secondary" }}
          >
            <ReactCountryFlag
              cdnUrl={FLAG_URL}
              countryCode={manufacturer.country}
              svg
              aria-hidden="true"
              style={{ fontSize: "1.1em", borderRadius: 2 }}
            />
            <Typography variant="body2">{formatCountryName(manufacturer.country)}</Typography>
          </Stack>
        )}
      </Box>
    </Stack>
    {manufacturer.description && (
      <Typography
        color="text.secondary"
        sx={{ mt: 1, maxWidth: "70ch", fontSize: { xs: "0.9rem", md: "1rem" } }}
      >
        {manufacturer.description}
      </Typography>
    )}
    <Stack direction="row" sx={{ mt: 1, alignItems: "center", flexWrap: "wrap", columnGap: 1 }}>
      <Button
        component={RouterLink}
        to={`/?manufacturer=${encodeURIComponent(manufacturer.fullName)}`}
        variant="outlined"
        sx={{ textTransform: "none", px: 1, minHeight: 40 }}
      >
        Open in library
      </Button>
      <MobileDetails label="Brand details">
        <Box sx={{ width: "100%", mt: 1.5, pt: 1.5, borderTop: 1, borderColor: "divider" }}>
          <Typography color="text.secondary" sx={{ maxWidth: "84ch" }}>
            {introduction.map((part) =>
              typeof part === "string" ? (
                part
              ) : (
                <Link key={part.to} component={RouterLink} to={part.to}>
                  {part.label}
                </Link>
              ),
            )}
            {!!highlights?.labProfiles && (
              <>
                {" "}
                {highlights.labProfiles}{" "}
                {highlights.labProfiles === 1 ? "profile includes" : "profiles include"}{" "}
                manufacturer lab data.
              </>
            )}
            {highlights?.standby && (
              <>
                {" "}
                <strong>{highlights.standby}</strong>
              </>
            )}
          </Typography>
          <Stack
            direction="row"
            sx={{ alignItems: "center", flexWrap: "wrap", columnGap: 2.5, rowGap: 1, mt: 1 }}
          >
            <Tooltip
              title="The same Home Assistant installation may report more than one profile."
              arrow
            >
              <Box>
                <InlineHeroStat
                  icon={<HomeIcon fontSize="small" />}
                  value={knownProfileInstallations}
                  label="Known installs"
                />
              </Box>
            </Tooltip>
            <ManufacturerAliases aliases={manufacturer.aliases} />
            {manufacturer.website && (
              <Button
                size="small"
                startIcon={<LanguageIcon />}
                href={manufacturer.website}
                target="_blank"
                rel="noopener noreferrer"
                sx={{ textTransform: "none" }}
              >
                Brand website
              </Button>
            )}
            <Button
              size="small"
              startIcon={<GitHubIcon />}
              href={`https://github.com/bramstroker/homeassistant-powercalc/tree/master/profile_library/${manufacturer.dirName}`}
              target="_blank"
              rel="noopener noreferrer"
              sx={{ textTransform: "none" }}
            >
              Library source
            </Button>
          </Stack>
          {!!highlights?.links.length && (
            <Stack
              component="nav"
              aria-label="Related comparisons and research"
              direction="row"
              sx={{ mt: 2, flexWrap: "wrap", columnGap: 2.5, rowGap: 1 }}
            >
              {highlights.links.map(({ to, label }) => (
                <Link key={to} component={RouterLink} to={to} variant="body2" underline="hover">
                  {label} →
                </Link>
              ))}
            </Stack>
          )}
        </Box>
      </MobileDetails>
    </Stack>
  </Paper>
);
