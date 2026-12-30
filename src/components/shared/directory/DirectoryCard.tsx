import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import { Box, Card, CardActionArea, Stack, Typography } from "@mui/material";
import type { ReactNode } from "react";
import { Link as RouterLink } from "react-router";

type Props = {
  to: string;
  title: string;
  subtitle: ReactNode;
  icon: ReactNode;
  heading?: "h2" | "h3";
  children?: ReactNode;
  trailing?: ReactNode;
};

export const DirectoryCard = ({
  to,
  title,
  subtitle,
  icon,
  heading = "h2",
  children,
  trailing,
}: Props) => (
  <Card
    variant="outlined"
    sx={{
      height: "100%",
      borderRadius: 2,
      "&:hover, &:focus-within": { borderColor: "primary.main" },
    }}
  >
    <CardActionArea
      component={RouterLink}
      to={to}
      prefetch="intent"
      sx={{
        p: 2,
        display: "flex",
        flexDirection: "column",
        alignItems: "stretch",
        justifyContent: "center",
        height: "100%",
        "&.Mui-focusVisible": {
          outline: "2px solid",
          outlineColor: "primary.main",
          outlineOffset: -3,
        },
      }}
    >
      <Stack direction="row" sx={{ alignItems: "center", gap: 1.5 }}>
        <Box sx={{ width: 44, height: 44, display: "grid", placeItems: "center", flexShrink: 0 }}>
          {icon}
        </Box>
        <Box sx={{ minWidth: 0, flex: 1, overflowWrap: "anywhere" }}>
          <Typography
            component={heading}
            variant="subtitle1"
            sx={{ lineHeight: 1.35, fontWeight: 700 }}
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
  </Card>
);
