import CompareArrowsIcon from "@mui/icons-material/CompareArrows";
import DownloadOutlinedIcon from "@mui/icons-material/DownloadOutlined";
import HelpOutlinedIcon from "@mui/icons-material/HelpOutlined";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import { Box, Button, IconButton, Link, Paper, Typography } from "@mui/material";

import { QUICK_START_URL } from "../../../config/site";
import type { PowerProfile } from "../../../types/PowerProfile";
import { downloadProfiles } from "../profileExport";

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

export const LibraryIntroduction = ({
  rows,
  comparing,
  onCompare,
}: {
  rows: PowerProfile[];
  comparing: boolean;
  onCompare: () => void;
}) => (
  <Box
    sx={{
      display: "flex",
      alignItems: "center",
      flex: 1,
      flexBasis: { xs: "100%", md: "auto" },
      flexWrap: "wrap",
      // Keep the first toolbar row the same height when filter chips wrap below it.
      minHeight: { md: 36 },
      // Share the button styles so the prerender only needs one set of MUI rules.
      "& > .MuiButton-root": {
        minWidth: 32,
        textTransform: "none",
        color: "text.secondary",
        "&:hover, &:has(+ :popover-open)": {
          color: "text.primary",
          bgcolor: "action.hover",
        },
      },
      "& > .compare-action": {
        ml: "auto",
        color: comparing ? "primary.main" : "text.secondary",
        "& .MuiButton-startIcon": { mr: 0.5 },
      },
      "& > .export-action": {
        anchorName: "--library-export",
        "& .MuiButton-startIcon": { mx: { xs: 0, sm: 0.75 } },
        "&:has(+ :popover-open) .MuiButton-endIcon": {
          transform: "rotate(180deg)",
        },
        "& .MuiButton-endIcon": {
          ml: 0.25,
          display: { xs: "none", sm: "inline-flex" },
        },
      },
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
        Powercalc automatically discovers most supported devices. Search by brand, model, product
        name or barcode to check support or find a profile for manual setup.
      </Typography>
      <Typography variant="subtitle2" component="p" sx={{ fontWeight: 700, mt: 2 }}>
        Where can I find the model number?
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
        Check the label on your device or its packaging. In Home Assistant, go to Settings → Devices
        &amp; services → Devices and open your device.
      </Typography>
      <Link
        href={QUICK_START_URL}
        variant="body2"
        sx={{ display: "inline-block", mt: 1.5, fontWeight: 600 }}
      >
        Powercalc Quick Start
      </Link>
    </Paper>
    <Button
      size="small"
      startIcon={<CompareArrowsIcon />}
      onClick={onCompare}
      className="compare-action"
    >
      {comparing ? "Cancel" : "Compare"}
    </Button>
    <Button
      size="small"
      aria-label="Export"
      popoverTarget="library-export"
      startIcon={<DownloadOutlinedIcon />}
      endIcon={<KeyboardArrowDownIcon />}
      disabled={!rows.length}
      className="export-action"
    >
      <Box component="span" sx={{ display: { xs: "none", sm: "inline" } }}>
        Export
      </Box>
    </Button>
    <Paper
      elevation={6}
      role="group"
      aria-label="Export search results"
      id="library-export"
      popover="auto"
      sx={{
        ...panel,
        width: 260,
        positionAnchor: "--library-export",
        right: 12,
        p: 1,
        "@supports (right: anchor(right))": { right: "anchor(right)" },
      }}
    >
      <Typography variant="subtitle2" sx={{ px: 1, pt: 0.5, fontWeight: 700 }}>
        Export results ({rows.length})
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ px: 1, mb: 0.75 }}>
        Includes all pages in the current sort order.
      </Typography>
      {(["csv", "json"] as const).map((format) => (
        <Button
          key={format}
          fullWidth
          startIcon={<DownloadOutlinedIcon />}
          disabled={!rows.length}
          sx={{
            justifyContent: "flex-start",
            minHeight: 44,
            textTransform: "none",
          }}
          onClick={(event) => {
            downloadProfiles(rows, format);
            event.currentTarget.closest<HTMLElement>("[popover]")?.hidePopover();
          }}
        >
          Download {format.toUpperCase()}
        </Button>
      ))}
    </Paper>
  </Box>
);
