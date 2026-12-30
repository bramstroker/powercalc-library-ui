import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import { Box, Card, CardActionArea, Stack, Typography } from "@mui/material";
import type { ReactNode } from "react";
import { Link as RouterLink } from "react-router";

type Props = {
  to: string;
  title: string;
  subtitle: ReactNode;
  icon?: ReactNode;
  heading?: "h2" | "h3";
  children?: ReactNode;
  trailing?: ReactNode;
  footer?: ReactNode;
};

export const DirectoryCard = ({
  to,
  title,
  subtitle,
  icon,
  heading = "h2",
  children,
  trailing,
  footer,
}: Props) => (
  <Card
    variant="outlined"
    sx={{
      height: "100%",
      display: "flex",
      flexDirection: "column",
      borderRadius: 2,
      "&:hover, &:focus-within": { borderColor: "primary.main" },
    }}
  >
    <CardActionArea
      component={RouterLink}
      to={to}
      prefetch="intent"
      sx={{
        p: icon ? 2 : { xs: 2, md: 2.5 },
        display: "flex",
        flexDirection: "column",
        alignItems: "stretch",
        justifyContent: icon ? "center" : "flex-start",
        flex: 1,
        "&.Mui-focusVisible": {
          outline: "2px solid",
          outlineColor: "primary.main",
          outlineOffset: -3,
        },
      }}
    >
      <Stack direction="row" sx={{ alignItems: "center", gap: 1.5 }}>
        {icon && (
          <Box sx={{ width: 44, height: 44, display: "grid", placeItems: "center", flexShrink: 0 }}>
            {icon}
          </Box>
        )}
        <Box sx={{ minWidth: 0, flex: 1, overflowWrap: "anywhere" }}>
          <Typography
            component={heading}
            variant="subtitle1"
            sx={{
              lineHeight: 1.35,
              fontWeight: 700,
              fontSize: icon ? "1rem" : { xs: "1rem", md: "1.125rem" },
            }}
          >
            {title}
          </Typography>
          {subtitle && (
            <Typography component="div" variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
              {subtitle}
            </Typography>
          )}
        </Box>
        {trailing}
        <ChevronRightIcon fontSize="small" color="action" />
      </Stack>
      {children}
    </CardActionArea>
    {footer && (
      <Stack
        direction="row"
        sx={{
          alignItems: "center",
          justifyContent: "space-between",
          gap: 0.5,
          flexWrap: "wrap",
          px: { xs: 1.5, md: 2.5 },
          py: 0.5,
          borderTop: 1,
          borderColor: "divider",
          bgcolor: "action.hover",
        }}
      >
        {footer}
      </Stack>
    )}
  </Card>
);
