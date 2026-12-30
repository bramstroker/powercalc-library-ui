import { Box, Stack, Typography } from "@mui/material";
import type { ReactNode } from "react";

type Props = {
  title: string;
  summary: string;
  actions?: ReactNode;
};

export const DirectoryHeader = ({ title, summary, actions }: Props) => (
  <Stack
    component="header"
    direction={{ xs: "column", md: "row" }}
    sx={{ alignItems: { md: "center" }, justifyContent: "space-between", gap: 1.5, mb: 2.5 }}
  >
    <Box>
      <Typography
        component="h1"
        variant="h3"
        sx={{
          fontSize: { xs: "1.875rem", md: "2.5rem" },
          fontWeight: 800,
          letterSpacing: "-0.025em",
        }}
      >
        {title}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75 }}>
        {summary}
      </Typography>
    </Box>
    {actions && (
      <Stack direction="row" sx={{ gap: 1.5, flexWrap: "wrap", alignItems: "center" }}>
        {actions}
      </Stack>
    )}
  </Stack>
);
