import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import BoltIcon from "@mui/icons-material/Bolt";
import HelpOutlinedIcon from "@mui/icons-material/HelpOutlined";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import LightbulbIcon from "@mui/icons-material/Lightbulb";
import PowerIcon from "@mui/icons-material/Power";
import ScienceOutlinedIcon from "@mui/icons-material/ScienceOutlined";
import SpeakerIcon from "@mui/icons-material/Speaker";
import { Box, Button, IconButton, Link, Paper, Typography } from "@mui/material";
import { Link as RouterLink } from "react-router";

import { studies } from "../../../config/research.mjs";

const studyIcons: Record<string, typeof LightbulbIcon> = {
  bulbs: LightbulbIcon,
  plugs: PowerIcon,
  ratings: BoltIcon,
  speakers: SpeakerIcon,
};

// Native popovers keep the links in the initial HTML and handle dismissal without JavaScript.
const panel = {
  m: 0,
  inset: "auto",
  top: 108,
  width: 360,
  maxWidth: "calc(100vw - 24px)",
  maxHeight: "calc(100dvh - 128px)",
  overflow: "auto",
  border: 1,
  borderColor: "divider",
  borderRadius: 2,
  "&:not(:popover-open)": { display: "none" },
  "@supports (top: anchor(bottom))": { top: "calc(anchor(bottom) + 6px)" },
};

const link = {
  display: "flex",
  alignItems: "center",
  gap: 1.5,
  textWrap: "balance",
  minHeight: 44,
  py: 1.25,
  px: 1.5,
  borderRadius: 1,
  "&:hover, &:focus-visible": { bgcolor: "action.hover" },
};

export const LibraryIntroduction = () => (
  <Box
    sx={{
      display: "flex",
      alignItems: "center",
      flex: 1,
      flexBasis: { xs: "100%", md: "auto" },
      flexWrap: "wrap",
      // Keep the first toolbar row the same height when filter chips wrap below it.
      minHeight: { md: 36 },
    }}
  >
    <Typography
      component="h1"
      variant="subtitle1"
      sx={{
        maxWidth: "calc(100% - 36px)",
        fontWeight: 700,
        fontSize: { xs: "0.875rem", sm: "1rem" },
      }}
    >
      Find a power profile
    </Typography>
    <IconButton
      size="small"
      aria-label="Search tips and model number help"
      popoverTarget="search-tips"
      sx={{ ml: 0.5, color: "text.secondary", anchorName: "--search-tips" }}
    >
      <HelpOutlinedIcon sx={{ fontSize: 18 }} />
    </IconButton>
    <Paper
      elevation={6}
      id="search-tips"
      popover="auto"
      sx={{
        ...panel,
        positionAnchor: "--search-tips",
        left: 12,
        p: 2,
        "@supports (left: anchor(left))": { left: { md: "anchor(left)" } },
      }}
    >
      <Typography variant="subtitle2" component="p" sx={{ fontWeight: 700 }}>
        Search tips
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
        Search by brand, model, product name or barcode. Choose the exact model and variant to
        estimate energy use in Home Assistant.
      </Typography>
      <Typography variant="subtitle2" component="p" sx={{ fontWeight: 700, mt: 2 }}>
        Where can I find the model number?
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
        Check the label on your device or its packaging. In Home Assistant, go to Settings → Devices
        &amp; services → Devices and open your device.
      </Typography>
    </Paper>
    <Button
      size="small"
      popoverTarget="library-research"
      startIcon={<ScienceOutlinedIcon />}
      endIcon={<KeyboardArrowDownIcon />}
      sx={{
        anchorName: "--library-research",
        ml: "auto",
        textTransform: "none",
        color: "text.secondary",
        "&:hover, &:has(+ :popover-open)": { color: "text.primary", bgcolor: "action.hover" },
        "&:has(+ :popover-open) .MuiButton-endIcon": { transform: "rotate(180deg)" },
        "& .MuiButton-endIcon": { ml: 0.25 },
      }}
    >
      Research
    </Button>
    <Paper
      elevation={6}
      component="nav"
      aria-label="Powercalc research"
      id="library-research"
      popover="auto"
      sx={{
        ...panel,
        positionAnchor: "--library-research",
        right: 12,
        p: 0.75,
        "@supports (right: anchor(right))": { right: "anchor(right)" },
      }}
    >
      {Object.entries(studies).map(([key, { path, title }]) => {
        const Icon = studyIcons[key] ?? ScienceOutlinedIcon;
        return (
          <Link
            key={path}
            component={RouterLink}
            to={path}
            color="inherit"
            variant="body2"
            underline="none"
            sx={link}
          >
            <Icon fontSize="small" color="primary" />
            {title}
          </Link>
        );
      })}
      <Box sx={{ mt: 0.5, pt: 0.5, borderTop: 1, borderColor: "divider" }}>
        <Link
          component={RouterLink}
          to="/research"
          color="inherit"
          variant="body2"
          underline="none"
          sx={{ ...link, justifyContent: "space-between", fontWeight: 600 }}
        >
          All Powercalc research <ArrowForwardIcon fontSize="small" color="primary" />
        </Link>
      </Box>
    </Paper>
  </Box>
);
