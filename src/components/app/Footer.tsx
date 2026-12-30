import GitHubIcon from "@mui/icons-material/GitHub";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import { Box, Button, Link, Paper, Typography } from "@mui/material";
import { Link as RouterLink } from "react-router";

import { useHydrated } from "../../hooks/useHydratedSearchParams";
import { DATASET_TERMS_PATH } from "../../seo/dataset";
import { EXPLORE_NAVIGATION } from "../header/exploreNavigation";
import { SupportPowercalcButton } from "../shared/SupportPowercalc";

const links = EXPLORE_NAVIGATION.flatMap((section) => section.items);
const shortcuts = new Set(["/compare", "/research", "/contribute", "/whats-new", "/about"]);
const primary = links.filter(({ path }) => shortcuts.has(path));
const secondary = links.filter(({ path }) => !shortcuts.has(path));

// A cached document can still contain last year's copyright on January 1.
const CopyrightYear = () => (useHydrated() ? new Date().getUTCFullYear() : __BUILD_YEAR__);

export const Footer = () => (
  <Box
    component="footer"
    sx={{
      containerType: "inline-size",
      mt: "auto",
      borderTop: 1,
      borderColor: "divider",
      bgcolor: "background.paper",
      px: { xs: 1.5, sm: 2, lg: 3 },
      py: { xs: 1, md: 0.5 },
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      flexWrap: "wrap",
      columnGap: 1,
      rowGap: 1,
      flexDirection: { xs: "column", md: "row" },
    }}
  >
    <Box
      component="nav"
      aria-label="Footer navigation"
      sx={{
        display: { xs: "grid", sm: "flex" },
        width: { xs: "100%", sm: "auto" },
        gridTemplateColumns: "auto auto auto",
        "@container (max-width: 18rem)": {
          gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
        },
        flexWrap: "wrap",
        overflowWrap: "anywhere",
        maxWidth: "100%",
        justifyContent: "space-between",
        columnGap: { xs: 0.75, sm: 1.5, md: 1, lg: 2.5 },
        alignItems: "center",
        "& a, & button": {
          display: "inline-flex",
          alignItems: "center",
          minHeight: { xs: 40, md: 36 },
          fontSize: { xs: "0.8125rem", lg: "0.875rem" },
        },
      }}
    >
      {primary.map(({ label, path }) => (
        <Link key={path} component={RouterLink} to={path} color="text.secondary" underline="hover">
          {label}
        </Link>
      ))}
      <Button
        popoverTarget="footer-links"
        endIcon={<KeyboardArrowDownIcon />}
        sx={{
          anchorName: "--more-links",
          justifyContent: "start",
          p: 0,
          minWidth: 0,
          textTransform: "none",
          color: "text.secondary",
          "& .MuiButton-endIcon": { ml: 0.25, mr: 0, transform: "rotate(180deg)" },
          "&:has(+ :popover-open) .MuiButton-endIcon": { transform: "none" },
        }}
      >
        More links
      </Button>
      <Paper
        id="footer-links"
        popover="auto"
        elevation={6}
        sx={{
          "&:not(:popover-open)": { display: "none" },
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,9rem),1fr))",
          position: "fixed",
          inset: "auto 0 64px",
          mx: "auto",
          my: 0,
          "@supports (bottom: anchor(top))": {
            bottom: "min(calc(anchor(top) + 6px), 45dvh)",
            maxHeight: "52dvh",
            left: { sm: "clamp(12px, calc(anchor(center) - 190px), 100vw - 392px)" },
            right: { sm: "auto" },
            positionAnchor: "--more-links",
          },
          width: 380,
          maxWidth: "calc(100vw - 24px)",
          maxHeight: "calc(100dvh - 80px)",
          border: 1,
          borderColor: "divider",
          borderRadius: 2,
          p: 1,
          "& a": {
            px: 1,
            borderRadius: 1,
            "&:hover, &:focus-visible": { bgcolor: "action.hover" },
          },
        }}
      >
        {secondary.map(({ label, path }) => (
          <Link
            key={path}
            component={RouterLink}
            to={path}
            color="inherit"
            underline="none"
            onClick={(event) =>
              event.currentTarget.closest<HTMLElement>("[popover]")?.hidePopover()
            }
          >
            {label}
          </Link>
        ))}
      </Paper>
    </Box>
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        flexWrap: "wrap",
        justifyContent: "center",
        columnGap: { xs: 2, md: 1.5, lg: 2 },
        rowGap: 1,
        width: { xs: "100%", sm: "auto" },
        borderTop: { xs: "1px solid", sm: 0 },
        borderColor: { xs: "divider" },
        pt: { xs: 1, sm: 0 },
      }}
    >
      <Link
        href="https://github.com/bramstroker/homeassistant-powercalc"
        target="_blank"
        rel="noopener noreferrer"
        color="inherit"
        variant="body2"
        underline="hover"
        sx={{ display: "inline-flex", alignItems: "center", gap: 0.5, minHeight: 36 }}
      >
        <GitHubIcon fontSize="small" /> GitHub
      </Link>
      <SupportPowercalcButton size="small" subtle />
      <Typography variant="caption" color="text.secondary">
        © <CopyrightYear /> Bram Gerritsen
        <br />
        <Link component={RouterLink} to={DATASET_TERMS_PATH} color="inherit">
          Profile data · CC BY 4.0
        </Link>
      </Typography>
    </Box>
  </Box>
);
