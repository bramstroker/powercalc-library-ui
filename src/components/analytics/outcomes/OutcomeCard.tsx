import { Box, Paper, Stack, Typography } from "@mui/material";
import type { ReactNode } from "react";

import { numberFormat } from "../../../utils/formatters";
import { humanizeIdentifier } from "../../../utils/profilePresentation";

import { type Counts, percent } from "./counts";

type Props = {
  title: string;
  counts?: Counts;
  categories: readonly (readonly [string, string, string])[];
  unit: string;
  summary?: ReactNode;
};

export const OutcomeCard = ({ title, counts = {}, categories, unit, summary }: Props) => {
  const total = Object.values(counts).reduce((sum, n) => sum + n, 0);
  const rows = categories.map(([key, label, color]) => ({
    key,
    label,
    color,
    count: counts[key] ?? 0,
  }));
  // Keep the denominator and legend complete if a client introduces another outcome.
  for (const [key, count] of Object.entries(counts)) {
    if (!categories.some(([id]) => id === key)) {
      rows.push({ key, label: humanizeIdentifier(key), color: "text.secondary", count });
    }
  }

  return (
    <Paper
      component="section"
      aria-label={title}
      variant="outlined"
      sx={{ p: 2, borderRadius: 2, height: "100%", fontVariantNumeric: "tabular-nums" }}
    >
      <Typography variant="h6" component="h2" sx={{ fontWeight: 700 }}>
        {title}
      </Typography>
      {!total ? (
        <Typography color="text.secondary" variant="body2">
          No counts reported yet.
        </Typography>
      ) : (
        <>
          <Typography variant="body2" color="text.secondary">
            {numberFormat.format(total)} {unit}
          </Typography>
          {summary}
          <Box
            aria-hidden
            sx={{ display: "flex", my: 2, height: 12, borderRadius: 1, overflow: "hidden" }}
          >
            {rows.map(({ key, color, count }) => (
              <Box key={key} sx={{ bgcolor: color, flex: count }} />
            ))}
          </Box>
          <Stack component="ul" aria-label={title} sx={{ m: 0, p: 0, listStyle: "none", gap: 1 }}>
            {rows.map(({ key, label, color, count }) => (
              <Box
                component="li"
                key={key}
                sx={{
                  display: "grid",
                  gridTemplateColumns: "10px minmax(0, 1fr) auto 4rem",
                  gap: 1,
                  alignItems: "center",
                }}
              >
                <Box
                  aria-hidden
                  sx={{ bgcolor: color, width: 10, height: 10, borderRadius: "50%" }}
                />
                <Typography variant="body2" sx={{ overflowWrap: "anywhere" }}>
                  {label}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {numberFormat.format(count)}
                </Typography>
                <Typography variant="body2" align="right" sx={{ fontWeight: 600 }}>
                  {percent.format(count / total)}
                </Typography>
              </Box>
            ))}
          </Stack>
        </>
      )}
    </Paper>
  );
};
