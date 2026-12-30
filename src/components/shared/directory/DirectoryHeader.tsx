import { Box, Stack, Typography } from "@mui/material";
import type { ReactNode } from "react";

import { PageTitle } from "../PageTitle";

type Props = {
  title: string;
  summary: ReactNode;
  icon?: ReactNode;
  actions?: ReactNode;
};

export const DirectoryHeader = ({ title, summary, icon, actions }: Props) => (
  <Stack
    component="header"
    direction={{ xs: "column", md: "row" }}
    sx={{ alignItems: { md: "center" }, justifyContent: "space-between", gap: 1.5, mb: 2.5 }}
  >
    <Stack direction="row" sx={{ alignItems: "center", gap: 2, minWidth: 0 }}>
      {icon}
      <Box sx={{ minWidth: 0, overflowWrap: "anywhere" }}>
        <PageTitle>{title}</PageTitle>
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ mt: 0.75, maxWidth: "84ch", textWrap: "pretty" }}
        >
          {summary}
        </Typography>
      </Box>
    </Stack>
    {actions && (
      <Stack
        direction="row"
        sx={{ gap: { xs: 1, sm: 1.5 }, flexWrap: "wrap", alignItems: "center", flexShrink: 0 }}
      >
        {actions}
      </Stack>
    )}
  </Stack>
);
