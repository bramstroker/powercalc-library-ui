import { Typography } from "@mui/material";
import type { ReactNode } from "react";

export const PageTitle = ({ children }: { children: ReactNode }) => (
  <Typography
    component="h1"
    variant="h3"
    sx={{
      fontSize: { xs: "1.875rem", md: "2.5rem" },
      fontWeight: 800,
      letterSpacing: "-0.025em",
      overflowWrap: "anywhere",
      textWrap: "balance",
    }}
  >
    {children}
  </Typography>
);
