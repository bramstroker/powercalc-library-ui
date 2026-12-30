import AppBar from "@mui/material/AppBar";
import Box from "@mui/material/Box";
import { indigo } from "@mui/material/colors";
import Container from "@mui/material/Container";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";

import { ColorModeToggle } from "./ColorModeToggle";
import { CurrencySelector } from "./CurrencySelector";
import { ExploreMenu } from "./ExploreMenu";
import { GlobalProfileSearch } from "./GlobalProfileSearch";
import { HeaderBrand } from "./HeaderBrand";

export type HeaderProps = {
  /** Rendered in the middle of the toolbar. The library grid passes its search field here. */
  searchSlot?: ReactNode;
  showCurrency?: boolean;
  /** Number of profiles currently shown. Omit when the page is not showing a filtered list. */
  resultCount?: number;
  /** Total number of profiles, supplied by pages that already have the library loaded. */
  totalCount?: number;
};

export const Header = ({
  searchSlot,
  showCurrency = false,
  resultCount,
  totalCount,
}: HeaderProps) => {
  const showResults = resultCount !== undefined && totalCount !== undefined;
  const currencyColumn = showCurrency ? " 96px" : "";
  const desktopActions = "minmax(9.75rem, auto) 40px" + currencyColumn;
  return (
    <AppBar
      position="static"
      // Without this MUI overrides the bar with its own dark-scheme background, which now wins over
      // the sx rule because it is applied through a color-scheme selector.
      enableColorOnDark
      // The bar pins its own background, so it must pin the foreground too: the dark scheme's
      // primary.contrastText is deliberately near-black (for filled primary controls) and would
      // otherwise paint the title and actions black on indigo.
      sx={{
        justifyContent: "center",
        backgroundColor: indigo[700],
        color: "common.white",
        containerType: "inline-size",
      }}
    >
      <Container maxWidth="xl">
        <Toolbar
          disableGutters
          sx={{
            // Reserve the trailing controls even when a network chunk ends after Explore.
            display: "grid",
            gridTemplateColumns: {
              xs: "2rem minmax(0, 1fr) 40px 40px" + currencyColumn,
              sm: "auto minmax(0, 1fr) " + desktopActions,
              md: showResults ? "auto minmax(0, 1fr) auto " + desktopActions : undefined,
            },
            "@media (max-width: 399px)": {
              gridTemplateColumns: showCurrency
                ? "2rem minmax(0, 1fr) repeat(3, 40px)"
                : "2rem minmax(0, 1fr) repeat(2, 40px)",
            },
            "@container (max-width: 16rem)": {
              gridTemplateColumns: showCurrency ? "1fr 40px 40px auto" : "1fr 40px 40px",
              "& > a": { width: 40 },
            },
            alignItems: "center",
            gap: { xs: 0.25, sm: 1 },
          }}
        >
          <HeaderBrand compactOnMobile />

          {/* Search takes the space between the brand and the actions on the right. */}
          <Box
            sx={{
              display: "flex",
              minWidth: 0,
              minHeight: 40,
              maxWidth: { sm: 280, md: 360 },
              ml: { sm: 2 },
              "@container (max-width: 16rem)": { gridColumn: "1 / -1", gridRow: 2, mb: 1 },
            }}
          >
            {searchSlot ?? <GlobalProfileSearch />}
          </Box>

          {showResults && (
            <Typography
              noWrap
              className="pending-count"
              role="status"
              aria-live="polite"
              aria-atomic="true"
              sx={{ display: { xs: "none", md: "block" } }}
            >
              {resultCount === totalCount
                ? `${totalCount} profiles`
                : `${resultCount} of ${totalCount} profiles`}
            </Typography>
          )}

          <ExploreMenu />
          <ColorModeToggle />
          {showCurrency && <CurrencySelector />}
        </Toolbar>
      </Container>
    </AppBar>
  );
};
