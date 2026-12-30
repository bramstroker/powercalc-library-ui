import ExploreOutlinedIcon from "@mui/icons-material/ExploreOutlined";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import { Tooltip } from "@mui/material";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import { memo, type KeyboardEvent } from "react";
import { Link as RouterLink, useLocation } from "react-router";

import { useHydrated } from "../../hooks/useHydratedSearchParams";

import styles from "./ExploreMenu.css?inline";
import { EXPLORE_NAVIGATION, exploreCurrent } from "./exploreNavigation";

const navigateGroup = (event: KeyboardEvent<HTMLDivElement>) => {
  const links = Array.from(event.currentTarget.querySelectorAll("a"));
  const current = links.indexOf(event.target as HTMLAnchorElement);
  if (current < 0 || event.altKey || event.ctrlKey || event.metaKey) return;
  let next: HTMLAnchorElement | undefined;
  switch (event.key) {
    case "ArrowDown":
      next = links[(current + 1) % links.length];
      break;
    case "ArrowUp":
      next = links.at(current - 1);
      break;
    case "Home":
      next = links[0];
      break;
    case "End":
      next = links.at(-1);
      break;
    default:
      if (event.key.length === 1) {
        next = [...links.slice(current + 1), ...links.slice(0, current + 1)].find((link) =>
          link.textContent?.toLowerCase().startsWith(event.key.toLowerCase()),
        );
      }
  }
  if (next) {
    event.preventDefault();
    next.focus();
  }
};

// The browser can open, dismiss and follow these links before React starts.
// Reserve icon space but avoid repeating every SVG in every static document.
const ExploreNavigation = memo(function ExploreNavigation({ pathname }: { pathname: string }) {
  const icons = useHydrated();
  return (
    <nav
      id="explore-menu"
      aria-label="Explore Powercalc"
      popover="auto"
      onToggle={(event) => {
        if (event.newState === "open")
          event.currentTarget.querySelector("a")?.focus({ preventScroll: true });
      }}
    >
      {EXPLORE_NAVIGATION.map((section, index) => (
        <div key={section.label}>
          <div id={`explore-section-${index}`}>{section.label}</div>
          <div role="menu" aria-labelledby={`explore-section-${index}`} onKeyDown={navigateGroup}>
            {section.items.map((item) => (
              <RouterLink
                key={item.path}
                role="menuitem"
                to={item.path}
                aria-current={exploreCurrent(pathname, item.path)}
                onClick={(event) => event.currentTarget.closest("nav")?.hidePopover()}
              >
                {icons && <item.icon />}
                {item.label}
              </RouterLink>
            ))}
          </div>
        </div>
      ))}
    </nav>
  );
});

export const ExploreMenu = () => {
  const location = useLocation();

  return (
    <>
      <style>{styles}</style>
      <Tooltip title="Explore">
        <Button
          color="inherit"
          popoverTarget="explore-menu"
          startIcon={<ExploreOutlinedIcon />}
          id="explore-button"
          aria-controls="explore-menu"
          aria-haspopup="true"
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

      <ExploreNavigation pathname={location.pathname} />
    </>
  );
};
