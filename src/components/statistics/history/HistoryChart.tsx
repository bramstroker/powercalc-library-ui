import { Box, Skeleton, Stack, Typography } from "@mui/material";
import { useQueries } from "@tanstack/react-query";

import { analyticsTimeSeriesQuery } from "../../../queries/analytics.query";
import { numberFormat } from "../../../utils/formatters";
import { TimeSeriesChart, periodLabel } from "../../shared/charts/TimeSeriesChart";
import { ReportError } from "../../shared/ReportError";
import { ReportPanel } from "../../shared/ReportPanel";

import { historyStart, seriesValues, type Period } from "./history";

export const gridSx = {
  display: "grid",
  gridTemplateColumns: { xs: "minmax(0,1fr)", md: "repeat(2,minmax(0,1fr))" },
  gap: 2,
  alignItems: "start",
};

export const useHistory = (
  keys: string[],
  bucket: Period["bucket"],
  today: Date,
  from = historyStart,
) =>
  useQueries({
    queries: keys.map((metric) => analyticsTimeSeriesQuery(metric, bucket, "UTC", from, today)),
  });

type Series = [key: string, label: string];
export const HistoryChart = ({
  title,
  metrics,
  period,
  today,
  kind = "last",
  note,
  wide = false,
  event,
}: {
  title: string;
  metrics: Series[];
  period: Period;
  today: Date;
  kind?: "last" | "sum";
  note?: string;
  wide?: boolean;
  event?: { date: string; text: string };
}) => {
  const { dates, bucket } = period;
  const queries = useHistory(
    metrics.map(([key]) => key),
    bucket,
    today,
    bucket === "month" ? historyStart : new Date(period.previous),
  );
  const lines = metrics.map(([, label], i) => ({
    label,
    ...seriesValues(queries[i].data ?? [], period, kind),
  }));
  const pending = queries.some((q) => q.isPending);
  const anyData = lines.some((l) => l.reported > 0);
  const marker = event && dates.includes(event.date) ? event : undefined;
  const axis = dates.map((d) => periodLabel(d, bucket));
  return (
    <ReportPanel title={title} sx={{ gridColumn: wide ? "1 / -1" : "auto" }}>
      {queries.map((q, i) =>
        q.isError ? (
          <ReportError key={metrics[i][0]} report={metrics[i][1]} retry={() => void q.refetch()} />
        ) : null,
      )}
      {pending ? (
        <Skeleton variant="rounded" height={240} sx={{ mt: 1 }} />
      ) : anyData ? (
        <>
          <Stack direction="row" sx={{ gap: 2, flexWrap: "wrap", my: 1 }}>
            {lines.map((l) => (
              <Box key={l.label}>
                <Typography
                  component="span"
                  variant="h5"
                  sx={{ fontWeight: 700, fontVariantNumeric: "tabular-nums" }}
                >
                  {l.value === null ? "—" : numberFormat.format(l.value)}
                </Typography>
                {l.change != null && (
                  <Typography
                    component="span"
                    sx={{
                      ml: 1,
                      fontWeight: 600,
                      color: l.change > 0 ? "success.main" : "text.secondary",
                    }}
                  >
                    {l.change === 0
                      ? "Unchanged"
                      : (l.change > 0 ? "+" : "") + numberFormat.format(l.change)}
                  </Typography>
                )}
                <Typography variant="body2" color="text.secondary">
                  {l.label}
                  {l.average != null && " · " + numberFormat.format(l.average) + "/wk over 4 weeks"}
                  {kind === "last" && l.lastDate ? " · " + periodLabel(l.lastDate, bucket) : ""}
                  {l.reported < dates.length
                    ? " · " + l.reported + "/" + dates.length + " " + bucket + "s reported"
                    : ""}
                </Typography>
              </Box>
            ))}
          </Stack>
          <TimeSeriesChart
            title={title}
            axis={axis}
            labels={bucket === "month" ? axis : dates}
            marker={marker ? axis[dates.indexOf(marker.date)] : undefined}
            bars={kind === "sum"}
            lines={lines.map((l) => ({ label: l.label, data: l.values }))}
          />
        </>
      ) : (
        !queries.some((q) => q.isError) && (
          <Typography sx={{ my: 2 }} color="text.secondary">
            No observations in this period.
          </Typography>
        )
      )}
      {marker && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          {marker.date} · {marker.text}
        </Typography>
      )}
      {note && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          {note}
        </Typography>
      )}
    </ReportPanel>
  );
};
