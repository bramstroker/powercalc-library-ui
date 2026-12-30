import { Box, Paper, Stack, Typography } from "@mui/material";
import type { ReactNode } from "react";

type Props = {
  id: string;
  icon: ReactNode;
  title: string;
  children: ReactNode;
  actions?: ReactNode;
};

export const InformationCard = ({ id, icon, title, children, actions }: Props) => (
  <Paper
    component="section"
    aria-labelledby={id}
    variant="outlined"
    sx={{
      p: { xs: 2, md: 2.5 },
      borderRadius: 2,
      height: "100%",
      display: "flex",
      flexDirection: "column",
      overflowWrap: "anywhere",
    }}
  >
    <Stack direction="row" sx={{ alignItems: "center", gap: 1.25, mb: 1.5 }}>
      <Box
        sx={{
          color: "primary.main",
          bgcolor: "action.hover",
          borderRadius: 1.5,
          p: 0.75,
          display: "flex",
        }}
      >
        {icon}
      </Box>
      <Typography
        id={id}
        component="h2"
        variant="h6"
        sx={{
          fontWeight: 700,
          fontSize: { xs: "1.125rem", md: "1.25rem" },
          lineHeight: 1.3,
          scrollMarginTop: 32,
        }}
      >
        {title}
      </Typography>
    </Stack>
    <Box sx={{ flex: 1, color: "text.secondary" }}>{children}</Box>
    {actions && (
      <Stack direction="row" sx={{ pt: 1.5, flexWrap: "wrap", columnGap: 2, rowGap: 0.5 }}>
        {actions}
      </Stack>
    )}
  </Paper>
);
