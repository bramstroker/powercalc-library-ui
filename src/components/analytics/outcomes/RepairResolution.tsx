import { Box, Stack, ToggleButton, ToggleButtonGroup, Typography } from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import type { RepairComparison } from "../../../api/analytics.api";
import { repairResolutionQuery } from "../../../queries/analytics.query";
import { numberFormat, percentFormat } from "../../../utils/formatters";
import { plural } from "../../../utils/plural";
import { ReportPanel } from "../../shared/ReportPanel";

const intervals = [1, 3, 7] as const;
const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

const example: RepairComparison[] = import.meta.env.DEV
  ? [
      {
        days: 1,
        captured_at: "2027-01-02T14:00:00Z",
        paired_installations: 500,
        repairs_before: 120,
        repairs_after: 80,
        overlapping_repairs: 72,
        affected_before: 76,
        affected_after: 53,
        affected_both: 49,
      },
    ]
  : [];

const Comparison = ({ report }: { report: RepairComparison }) => {
  const {
    repairs_before: before,
    repairs_after: after,
    overlapping_repairs: both,
    affected_before: initial,
    affected_after: final,
    affected_both: affectedBoth,
  } = report;
  const end = new Date(report.captured_at);
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - report.days);
  const scale = Math.max(before, after, 1);
  const change = after - before;
  const metrics = [
    {
      label: "No longer open",
      value: before - both,
      base: before,
      period: "initial",
      color: "success.main",
    },
    { label: "Still open", value: both, base: before, period: "initial", color: "primary.main" },
    {
      label: "Newly open",
      value: after - both,
      base: after,
      period: "current",
      color: "warning.main",
    },
  ];
  return (
    <Stack sx={{ gap: 2 }}>
      <Typography variant="body2" color="text.secondary">
        {plural(report.paired_installations, "installation")} reported counts on both dates,
        including zeros. Partial data through {dateFormat.format(end)}, {end.getUTCFullYear()} at{" "}
        {report.captured_at.slice(11, 16)} UTC.
      </Typography>
      <Stack sx={{ gap: 1 }}>
        <Stack direction="row" sx={{ alignItems: "baseline", flexWrap: "wrap", columnGap: 1 }}>
          <Typography component="h3" variant="subtitle1" sx={{ fontWeight: 700 }}>
            Open repairs
          </Typography>
          <Typography
            variant="body2"
            sx={{
              fontWeight: 600,
              color: change < 0 ? "success.main" : change > 0 ? "warning.main" : "text.secondary",
            }}
          >
            {change === 0
              ? "No change"
              : `${change < 0 ? "Down" : "Up"} ${numberFormat.format(Math.abs(change))}`}
            {before > 0 && change !== 0 && ` (${percentFormat.format(Math.abs(change) / before)})`}
          </Typography>
        </Stack>
        {[
          { date: start, total: before, color: "success.main" },
          { date: end, total: after, color: "warning.main" },
        ].map(({ date, total, color }) => (
          <Box
            key={date.toISOString()}
            sx={{
              display: "grid",
              gridTemplateColumns: "4rem 1fr auto",
              alignItems: "center",
              gap: 1,
            }}
          >
            <Typography variant="body2">{dateFormat.format(date)}</Typography>
            <Box
              aria-hidden
              sx={{
                display: "flex",
                bgcolor: "action.hover",
                height: 14,
                borderRadius: 1,
                overflow: "hidden",
              }}
            >
              <Box sx={{ width: `${(both / scale) * 100}%`, bgcolor: "primary.main" }} />
              <Box sx={{ width: `${((total - both) / scale) * 100}%`, bgcolor: color }} />
            </Box>
            <Typography
              variant="body2"
              sx={{ fontWeight: 700, textAlign: "right", minWidth: "3em" }}
            >
              {numberFormat.format(total)}
            </Typography>
          </Box>
        ))}
      </Stack>
      <Box
        component="ul"
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", sm: "repeat(3, 1fr)" },
          gap: 1,
          m: 0,
          p: 0,
          listStyle: "none",
        }}
      >
        {metrics.map(({ label, value, base, period, color }) => (
          <Stack key={label} component="li" sx={{ gap: 0.25 }}>
            <Stack direction="row" sx={{ gap: 1, alignItems: "center" }}>
              <Box
                aria-hidden
                sx={{ width: 10, height: 10, borderRadius: "50%", bgcolor: color }}
              />
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                {label}
              </Typography>
            </Stack>
            <Stack direction="row" sx={{ gap: 1, alignItems: "baseline", flexWrap: "wrap" }}>
              <Typography variant="h6" component="span" sx={{ fontWeight: 700 }}>
                {numberFormat.format(value)}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {base > 0
                  ? `${percentFormat.format(value / base)} of ${period} repairs`
                  : `No ${period} repairs`}
              </Typography>
            </Stack>
          </Stack>
        ))}
      </Box>
      <Box sx={{ borderTop: 1, borderColor: "divider", pt: 1.5 }}>
        <Typography variant="body2">
          {initial > 0 ? (
            <>
              <strong>
                {numberFormat.format(initial - affectedBoth)} of{" "}
                {plural(initial, "affected installation")} (
                {percentFormat.format((initial - affectedBoth) / initial)})
              </strong>{" "}
              went down to zero open repairs.
            </>
          ) : (
            "No installations had open repairs on the first date."
          )}{" "}
          {final === affectedBoth ? (
            "No new installations were affected."
          ) : (
            <>{plural(final - affectedBoth, "installation")} went from none to at least one.</>
          )}
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.75 }}>
          Estimated from changes in counts by installation and repair type. Individual repairs
          cannot be tracked. Dismissing or hiding an issue also removes it from the count.
        </Typography>
      </Box>
    </Stack>
  );
};

export const RepairResolution = ({ preview }: { preview: boolean }) => {
  const [days, setDays] = useState<RepairComparison["days"]>(1);
  const query = useQuery({ ...repairResolutionQuery(), enabled: !preview });
  const report = (preview ? example : query.data)?.find((row) => row.days === days);
  return (
    <ReportPanel
      title="Repair resolution"
      actions={
        <ToggleButtonGroup
          size="small"
          exclusive
          value={days}
          aria-label="Comparison interval"
          onChange={(_, value) => {
            if (value) setDays(value);
          }}
        >
          {intervals.map((interval) => (
            <ToggleButton key={interval} value={interval} sx={{ px: 1.5, textTransform: "none" }}>
              {plural(interval, "day")}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      }
    >
      <Box aria-live="polite">
        {report?.paired_installations ? (
          <Comparison report={report} />
        ) : (
          <Typography variant="body2" color="text.secondary">
            {!preview && query.isPending
              ? "Loading repair comparisons…"
              : !preview && query.isError
                ? "Repair comparisons are temporarily unavailable."
                : `No paired reports yet for the ${days}-day comparison. An installation must report repair counts on both UTC dates.`}
          </Typography>
        )}
      </Box>
    </ReportPanel>
  );
};
