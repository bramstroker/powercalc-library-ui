import ExploreOutlinedIcon from "@mui/icons-material/ExploreOutlined";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import { Tooltip } from "@mui/material";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import MenuItem from "@mui/material/MenuItem";
import MenuList from "@mui/material/MenuList";
import Popover from "@mui/material/Popover";
import Typography from "@mui/material/Typography";
import { memo, useCallback, useState, type MouseEvent } from "react";
import { Link as RouterLink, useLocation } from "react-router";

import { EXPLORE_NAVIGATION, exploreCurrent } from "./exploreNavigation";

type ExploreNavigationProps = {
  pathname: string;
  onClose: () => void;
};

// Keep the navigation ready while hidden. Opening the popover should only position and reveal
// it, rather than mounting and styling all its links during the click on a slower phone.
const ExploreNavigation = memo(function ExploreNavigation({
  pathname,
  onClose,
}: ExploreNavigationProps) {
  return (
    <Box
      component="nav"
      aria-label="Explore Powercalc"
      sx={{
        display: "grid",
        gridTemplateColumns: { xs: "repeat(2,minmax(0,1fr))", md: "repeat(4,minmax(0,1fr))" },
        p: { xs: 1, sm: 2 },
        columnGap: { xs: 0.75, sm: 2 },
        rowGap: 1.25,
      }}
    >
      {EXPLORE_NAVIGATION.map((section, index) => (
        <Box
          key={section.label}
          sx={{
            borderTopStyle: "solid",
            borderTopWidth: { xs: index >= 2 ? 1 : 0, md: 0 },
            borderColor: "divider",
            pt: { xs: index >= 2 ? 1.25 : 0, md: 0 },
          }}
        >
          <Typography
            component="div"
            id={`explore-section-${index}`}
            variant="overline"
            color="text.secondary"
            sx={{
              px: 1,
              mb: 0.5,
              fontWeight: 700,
              fontSize: { xs: 11, sm: 12 },
              lineHeight: 2,
              letterSpacing: "0.06em",
            }}
          >
            {section.label}
          </Typography>
          <MenuList disablePadding aria-labelledby={`explore-section-${index}`}>
            {section.items.map((item) => (
              <MenuItem
                key={item.path}
                component={RouterLink}
                to={item.path}
                onClick={onClose}
                aria-current={exploreCurrent(pathname, item.path)}
                sx={{
                  px: 1,
                  py: 0.75,
                  borderRadius: 1.5,
                  whiteSpace: "normal",
                  minHeight: { xs: 44, sm: 44 },
                  fontSize: { xs: 14, sm: 15 },
                  lineHeight: 1.35,
                  gap: { xs: 0.75, sm: 1.25 },
                  "&[aria-current]": {
                    color: "text.primary",
                    fontWeight: 700,
                    bgcolor: "action.selected",
                  },
                  "&.Mui-focusVisible": {
                    outline: "2px solid",
                    outlineColor: "primary.main",
                    outlineOffset: -2,
                  },
                }}
              >
                <item.icon
                  sx={{
                    fontSize: { xs: 18, sm: 20 },
                    "@media (max-width: 359px)": { display: "none" },
                  }}
                />
                {item.label}
              </MenuItem>
            ))}
          </MenuList>
        </Box>
      ))}
    </Box>
  );
});

export const ExploreMenu = () => {
  const location = useLocation();
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const open = Boolean(anchorEl);
  const close = useCallback(() => setAnchorEl(null), []);

  return (
    <>
      <Tooltip title="Explore">
        <Button
          color="inherit"
          onClick={(event: MouseEvent<HTMLButtonElement>) => setAnchorEl(event.currentTarget)}
          startIcon={<ExploreOutlinedIcon />}
          id="explore-button"
          aria-controls={open ? "explore-menu" : undefined}
          aria-haspopup="true"
          aria-expanded={open ? "true" : undefined}
          aria-label="Explore"
          sx={{
            minWidth: { xs: 40, sm: 64 },
            minHeight: 40,
            justifyContent: { xs: "center", sm: "flex-start" },
            px: { xs: 1, sm: 2 },
            "& .MuiButton-startIcon": {
              m: { xs: 0, sm: "0 8px 0 -4px" },
            },
          }}
        >
          <Box component="span" sx={{ display: { xs: "none", sm: "inline" } }}>
            Explore
          </Box>
          <KeyboardArrowDownIcon sx={{ display: { xs: "none", sm: "block" }, ml: 0.5 }} />
        </Button>
      </Tooltip>

      <Popover
        id="explore-menu"
        keepMounted
        marginThreshold={8}
        anchorEl={anchorEl}
        open={open}
        onClose={close}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        slotProps={{
          transition: {
            onEntering: (paper) =>
              paper.querySelector<HTMLElement>('[role="menuitem"]')?.focus({ preventScroll: true }),
          },
          paper: {
            sx: {
              mt: 1,
              width: { xs: "calc(100vw - 16px)", sm: 500, md: 940 },
              borderRadius: 2.5,
              maxWidth: "calc(100vw - 16px)",
              maxHeight: "calc(100vh - 80px)",
            },
          },
        }}
      >
        <ExploreNavigation pathname={location.pathname} onClose={close} />
      </Popover>
    </>
  );
};
