import { Paper, Stack, Typography, type SxProps, type Theme } from "@mui/material";
import type { ReactNode } from "react";

type Props = {
  title: string;
  level?: "h2" | "h3";
  actions?: ReactNode;
  children: ReactNode;
  sx?: SxProps<Theme>;
};

export const ReportPanel = ({ title, level = "h2", actions, children, sx = [] }: Props) => (
  <Paper
    component="section"
    aria-label={title}
    variant="outlined"
    sx={[
      { p: { xs: 1.5, sm: 2 }, borderRadius: 2, minWidth: 0, fontVariantNumeric: "tabular-nums" },
      ...(Array.isArray(sx) ? sx : [sx]),
    ]}
  >
    <Stack
      direction="row"
      sx={{ alignItems: "center", flexWrap: "wrap", gap: 1, mb: actions ? 1.5 : 0.5 }}
    >
      <Typography component={level} variant="h6" sx={{ fontWeight: 700, mr: "auto" }}>
        {title}
      </Typography>
      {actions}
    </Stack>
    {children}
  </Paper>
);
