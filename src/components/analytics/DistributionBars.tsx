import { Box, LinearProgress, Stack, Typography } from "@mui/material";
import type { ReactNode } from "react";

type BarProps = {
  value: number;
  max: number;
  label?: string;
  valueText?: string;
};

// In a table the values already have labelled cells. Keep the bar decorative there.
export const DistributionBar = ({ value, max, label, valueText }: BarProps) => (
  <LinearProgress
    variant="determinate"
    aria-hidden={label ? undefined : true}
    aria-label={label}
    aria-valuetext={valueText}
    max={max}
    value={Math.min(max, value)}
    sx={{
      height: 6,
      borderRadius: 1,
      bgcolor: "action.disabledBackground",
      "& .MuiLinearProgress-bar": { borderRadius: 1, transition: "none" },
    }}
  />
);

type Props = {
  title: string;
  unit: string;
  max: number;
  rows: {
    id: string;
    label: string;
    value: number;
    primary: string;
    secondary?: string;
    icon?: ReactNode;
    detail?: ReactNode;
  }[];
};

export const DistributionBars = ({ title, unit, max, rows }: Props) => (
  <Stack
    component="ul"
    aria-label={title}
    sx={{ m: 0, p: 0, gap: 1.5, listStyle: "none", fontVariantNumeric: "tabular-nums" }}
  >
    {rows.map(({ id, label, icon, primary, secondary, value, detail }) => (
      <Box component="li" key={id}>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: secondary
              ? "minmax(0, 1fr) auto minmax(4.5rem, auto)"
              : "minmax(0, 1fr) auto",
            alignItems: "center",
            columnGap: 1,
            mb: 0.5,
          }}
        >
          <Stack direction="row" sx={{ gap: 1, alignItems: "center" }}>
            {icon}
            <Typography variant="body2" sx={{ overflowWrap: "anywhere", fontWeight: 500 }}>
              {label}
            </Typography>
          </Stack>
          {secondary && (
            <Typography variant="body2" color="text.secondary" align="right">
              {secondary}
            </Typography>
          )}
          <Typography variant="body2" align="right" sx={{ fontWeight: 600 }}>
            {primary}
          </Typography>
        </Box>
        <DistributionBar label={`${label} ${unit}`} valueText={primary} value={value} max={max} />
        {detail && (
          <Typography component="div" variant="caption" color="text.secondary" sx={{ mt: 0.5 }}>
            {detail}
          </Typography>
        )}
      </Box>
    ))}
  </Stack>
);
