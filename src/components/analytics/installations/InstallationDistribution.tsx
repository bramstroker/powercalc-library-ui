import { Paper, Stack, Typography } from "@mui/material";
import type { ReactNode } from "react";

import { numberFormat } from "../../../utils/formatters";
import { DistributionBars } from "../DistributionBars";

import { DistributionDialog } from "./DistributionDialog";

export type DistributionRow = {
  id: string;
  label: string;
  count: number;
  percentage: number;
  icon?: ReactNode;
  detail?: ReactNode;
};

type Props = {
  title: string;
  rows: DistributionRow[];
  dialogColumn?: string;
  limit?: number;
  action?: ReactNode;
  description?: string;
  empty: ReactNode;
};

export const InstallationDistribution = ({
  title,
  rows,
  limit,
  action,
  dialogColumn,
  description,
  empty,
}: Props) => {
  const visible = rows.slice(0, limit);
  if (limit !== undefined && rows.length > limit) {
    // Missing values are not part of "Other". Only add reported categories.
    const rest = rows.slice(limit);
    visible.push({
      id: "__other__",
      label: "Other",
      count: rest.reduce((sum, row) => sum + row.count, 0),
      percentage: rest.reduce((sum, row) => sum + row.percentage, 0),
    });
  }

  return (
    <Paper
      component="section"
      aria-label={title}
      variant="outlined"
      sx={{ borderRadius: 2, p: 2, height: "100%" }}
    >
      <Stack
        direction="row"
        sx={{
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          columnGap: 1,
          mb: 1.5,
        }}
      >
        <Typography component="h2" variant="h6" sx={{ fontWeight: 700 }}>
          {title}
        </Typography>
        {(action || (dialogColumn && rows.length > 0)) && (
          <Stack direction="row" sx={{ alignItems: "center", flexWrap: "wrap", gap: 1 }}>
            {action}
            {dialogColumn && rows.length > 0 && (
              <DistributionDialog title={title} column={dialogColumn} rows={rows} />
            )}
          </Stack>
        )}
      </Stack>
      {description && (
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          {description}
        </Typography>
      )}
      {visible.length === 0 ? (
        empty
      ) : (
        <DistributionBars
          title={title}
          unit="share of installations"
          max={100}
          rows={visible.map(({ percentage, count, ...row }) => ({
            ...row,
            value: percentage,
            primary: `${percentage.toFixed(2)}%`,
            secondary: numberFormat.format(count),
          }))}
        />
      )}
    </Paper>
  );
};
