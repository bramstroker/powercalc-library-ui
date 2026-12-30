import CloseIcon from "@mui/icons-material/Close";
import FilterListIcon from "@mui/icons-material/FilterList";
import { Box, Button, Drawer, IconButton, Stack, Typography, useMediaQuery } from "@mui/material";
import { useEffect, useState, type ReactNode } from "react";

import { DESKTOP_MEDIA_QUERY } from "../../hooks/useIsDesktop";
import { plural } from "../../utils/plural";

type Props = {
  children: ReactNode;
  activeCount: number;
  resultCount: number;
  onClear: () => void;
};

/** The same URL-backed fields appear inline on desktop and in a drawer on mobile. */
export const ResponsiveFilters = ({ children, activeCount, resultCount, onClear }: Props) => {
  const [open, setOpen] = useState(false);
  const desktop = useMediaQuery(DESKTOP_MEDIA_QUERY);
  useEffect(() => {
    if (desktop) setOpen(false);
  }, [desktop]);

  return (
    <>
      <Button
        startIcon={<FilterListIcon />}
        variant={activeCount ? "contained" : "outlined"}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        sx={{ display: { md: "none" }, minHeight: 40, textTransform: "none", px: 1.5 }}
      >
        Filters{activeCount > 0 && ` (${activeCount})`}
      </Button>
      {!open && <Box sx={{ display: { xs: "none", md: "contents" } }}>{children}</Box>}
      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        slotProps={{ paper: { "aria-label": "Filters", sx: { width: 340, maxWidth: "100%" } } }}
      >
        <Stack direction="row" sx={{ alignItems: "center", px: 2, py: 1, gap: 1 }}>
          <Typography component="h2" variant="h6" sx={{ flex: 1 }}>
            Filters
          </Typography>
          {activeCount > 0 && <Button onClick={onClear}>Clear filters</Button>}
          <IconButton aria-label="Close filters" onClick={() => setOpen(false)}>
            <CloseIcon />
          </IconButton>
        </Stack>
        <Box
          sx={{
            display: "grid",
            gap: 2,
            p: 2,
            flex: 1,
            alignContent: "start",
            overflowY: "auto",
            "& label": { display: "grid", gap: 0.5, typography: "body2", color: "text.secondary" },
            "& select": {
              height: 44,
              px: 1,
              minWidth: 0,
              font: "inherit",
              fontSize: "1rem",
              color: "text.primary",
              bgcolor: "background.paper",
              border: 1,
              borderColor: "divider",
              borderRadius: 1,
            },
          }}
        >
          {open && children}
        </Box>
        <Box
          sx={{
            p: 2,
            pb: "max(16px, env(safe-area-inset-bottom))",
            borderTop: 1,
            borderColor: "divider",
          }}
        >
          <Button fullWidth size="large" variant="contained" onClick={() => setOpen(false)}>
            <span aria-live="polite" aria-atomic="true">
              Show {plural(resultCount, "result")}
            </span>
          </Button>
        </Box>
      </Drawer>
    </>
  );
};
