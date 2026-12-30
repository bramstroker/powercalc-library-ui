import { Box, Stack, Typography } from "@mui/material";
import type { ReactNode } from "react";

type Props = {
  id: string;
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
};

export const SectionHeader = ({ id, title, description, actions }: Props) => (
  <Stack
    direction={{ xs: "column", md: "row" }}
    sx={{ alignItems: { md: "center" }, justifyContent: "space-between", gap: 1, mb: 2 }}
  >
    <Box>
      <Typography component="h2" variant="h5" id={id} sx={{ fontWeight: 750 }}>
        {title}
      </Typography>
      {description && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, maxWidth: "72ch" }}>
          {description}
        </Typography>
      )}
    </Box>
    {actions && (
      <Stack
        direction="row"
        sx={{ columnGap: 2, rowGap: 1, flexWrap: "wrap", alignItems: "center" }}
      >
        {actions}
      </Stack>
    )}
  </Stack>
);
