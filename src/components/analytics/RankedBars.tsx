import { Box, Typography } from "@mui/material";
import type { ReactNode } from "react";

type Props = {
  title: string;
  rows: { id: string; label: ReactNode; value: number; formatted: string }[];
};

// Keep the exact values and links in the reading order, including on narrow screens.
export const RankedBars = ({ title, rows }: Props) => {
  const scale = Math.max(1, ...rows.map((row) => row.value));
  return (
    <Box
      component="ol"
      aria-label={title}
      sx={{ listStyle: "none", m: 0, p: 0, fontVariantNumeric: "tabular-nums" }}
    >
      {rows.map(({ id, label, value, formatted }, index) => (
        <Box
          component="li"
          key={id}
          sx={{
            display: "grid",
            alignItems: "center",
            gridTemplateColumns: {
              xs: "1.5rem minmax(0,1fr) auto",
              sm: "1.5rem minmax(0, 32%) 1fr 4.5rem",
            },
            columnGap: 1,
            rowGap: 0.5,
            py: 0.75,
          }}
        >
          <Typography variant="caption" color="text.secondary" aria-hidden>
            {index + 1}
          </Typography>
          <Typography component="div" variant="body2" sx={{ overflowWrap: "anywhere" }}>
            {label}
          </Typography>
          <Box
            aria-hidden
            sx={{
              gridColumn: { xs: "2 / -1", sm: "auto" },
              gridRow: { xs: 2, sm: "auto" },
              height: 10,
              borderRadius: 1,
              bgcolor: "action.hover",
              overflow: "hidden",
            }}
          >
            <Box
              sx={{
                width: `${(100 * value) / scale}%`,
                height: "100%",
                bgcolor: "primary.main",
                borderRadius: 1,
              }}
            />
          </Box>
          <Typography variant="body2" align="right" sx={{ fontWeight: 600 }}>
            {formatted}
          </Typography>
        </Box>
      ))}
    </Box>
  );
};
