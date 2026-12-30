import { createTheme } from "@mui/material";

declare module "@mui/material/styles" {
  interface CssThemeVariables {
    enabled: true;
  }
}

/**
 * Both color schemes are defined so the toggle can switch between them at runtime; MUI persists the
 * choice itself. `dark` stays the default (see `defaultMode` on the ThemeProvider in index.tsx).
 *
 * Note: with color schemes enabled, `theme.palette.mode` is not reliable inside `sx` callbacks —
 * use `theme.applyStyles('light', {...})` instead.
 */
export const theme = createTheme({
  typography: { button: { textTransform: "none" } },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        "header.MuiAppBar-root :is(a, button):focus-visible": {
          outline: "2px solid currentColor",
          outlineOffset: -2,
        },
        "main:focus-visible": {
          outline: "2px solid var(--mui-palette-primary-main)",
          outlineOffset: -2,
        },
        ":is(main, footer) :is(a, button, summary):focus-visible": {
          outline: "2px solid var(--mui-palette-primary-main)",
          outlineOffset: 3,
        },
      },
    },
  },
  cssVariables: {
    colorSchemeSelector: "data-mui-color-scheme",
  },
  colorSchemes: {
    dark: {
      palette: {
        // Preserve text contrast on elevated surfaces and selected controls.
        primary: { main: "#909fe6", contrastText: "rgba(0, 0, 0, 0.87)" },
        secondary: { main: "#f50057" },
      },
    },
    light: {
      palette: {
        primary: { main: "#3f51b5" },
        info: { main: "#036aa6" },
        warning: { main: "#a94b00" },
        secondary: { main: "#f50057" },
      },
    },
  },
});
