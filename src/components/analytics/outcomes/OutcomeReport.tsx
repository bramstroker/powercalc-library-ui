import { Alert, Stack, Typography } from "@mui/material";
import { useSuspenseQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";

import { useUrlSearchParams } from "../../../hooks/useUrlSearchParams";
import { sensorDimensionsQuery } from "../../../queries/analytics.query";
import { AnalyticsHeader } from "../AnalyticsHeader";

import { groupCounts, type ReportCounts } from "./counts";

type Props = {
  title: string;
  description: string;
  dimensions: string[];
  example?: ReportCounts;
  children: (counts: ReportCounts, preview: boolean) => ReactNode;
};

export const OutcomeReport = ({ title, description, dimensions, example, children }: Props) => {
  const { data } = useSuspenseQuery(sensorDimensionsQuery());
  const { searchParams } = useUrlSearchParams();
  const preview = import.meta.env.DEV && searchParams.get("example") === "1" && example;
  const counts = preview || groupCounts(data, dimensions);

  return (
    <>
      <AnalyticsHeader title={title} description={description} showSampleSize={false} />
      <Stack sx={{ gap: 2 }}>
        {preview && (
          <Alert severity="info">Preview with sample data. These figures are fictional.</Alert>
        )}
        {Object.keys(counts).length ? (
          <>
            {children(counts, Boolean(preview))}
            <Typography variant="caption" color="text.secondary">
              Unless a comparison is shown, counts come from the latest report per installation. The
              number of installations reporting each field can vary.
            </Typography>
          </>
        ) : (
          <Alert severity="info">
            No {title.toLowerCase()} data yet. Results will appear when installations report these
            counts.
          </Alert>
        )}
      </Stack>
    </>
  );
};
