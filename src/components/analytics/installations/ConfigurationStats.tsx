import { Alert, Grid, Paper, Stack, Typography } from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router";

import type { ConfigurationStat } from "../../../api/analytics.api";
import { useHydrated } from "../../../hooks/useHydratedSearchParams";
import { configurationStatsQuery } from "../../../queries/analytics.query";
import { numberFormat } from "../../../utils/formatters";
import { DistributionBars } from "../DistributionBars";
import { ReportError } from "../ReportError";

const labels = {
  config_entry_count: "Configuration entries",
  custom_profile_count: "Installed custom profiles",
};

const format = (n: number) =>
  n > 0 && n < 0.01 ? "<0.01" : n.toLocaleString("en-US", { maximumFractionDigits: 2 });

const ConfigurationCard = ({
  prop,
  row,
}: {
  prop: ConfigurationStat["prop"];
  row?: ConfigurationStat;
}) => (
  <Paper
    component="section"
    aria-label={labels[prop]}
    variant="outlined"
    sx={{ p: 2, borderRadius: 2, height: "100%" }}
  >
    <Typography component="h3" variant="h6" sx={{ fontWeight: 700 }}>
      {labels[prop]}
    </Typography>
    {row && row.installation_count > 0 ? (
      <>
        <Typography color="text.secondary" variant="body2" sx={{ mb: 2 }}>
          {numberFormat.format(row.installation_count)} reporting installations · Mean{" "}
          {format(row.avg_value)}
        </Typography>
        <DistributionBars
          title={labels[prop]}
          unit="per installation"
          max={row.p95_value || 1}
          rows={[
            { id: "p50", label: "Median", value: row.p50_value },
            { id: "p90", label: "90th percentile", value: row.p90_value },
            { id: "p95", label: "95th percentile", value: row.p95_value },
          ].map((item) => ({ ...item, primary: format(item.value) }))}
        />
      </>
    ) : (
      <Typography color="text.secondary" variant="body2">
        No counts reported yet.
      </Typography>
    )}
  </Paper>
);

export const ConfigurationStats = () => {
  const [searchParams] = useSearchParams();
  const hydrated = useHydrated();
  const preview = import.meta.env.DEV && hydrated && searchParams.get("example") === "1";
  const { data, isError, refetch } = useQuery({
    ...configurationStatsQuery(),
    enabled: hydrated && !preview,
  });
  const rows =
    import.meta.env.DEV && preview
      ? [
          {
            prop: "config_entry_count" as const,
            installation_count: 8050,
            avg_value: 16.4,
            p50_value: 9,
            p90_value: 38,
            p95_value: 56,
          },
          {
            prop: "custom_profile_count" as const,
            installation_count: 7960,
            avg_value: 0.023,
            p50_value: 0,
            p90_value: 0,
            p95_value: 0,
          },
        ]
      : data;
  return (
    <Stack component="section" sx={{ mt: 3, gap: 1.5 }}>
      <Typography variant="h5" component="h2" sx={{ fontWeight: 700 }}>
        Configuration per installation
      </Typography>
      {preview && (
        <Alert severity="info">
          Preview with sample data. Only the two configuration cards below use fictional figures.
        </Alert>
      )}
      {rows ? (
        <>
          <Typography variant="body2" color="text.secondary">
            Each card includes reported zeros and scales to its 95th percentile. About 95% of
            installations reported that many items or fewer.
          </Typography>
          <Grid container spacing={2}>
            {(["config_entry_count", "custom_profile_count"] as const).map((prop) => (
              <Grid key={prop} size={{ xs: 12, md: 6 }}>
                <ConfigurationCard prop={prop} row={rows.find((item) => item.prop === prop)} />
              </Grid>
            ))}
          </Grid>
        </>
      ) : isError ? (
        <ReportError report="configuration statistics" retry={() => void refetch()} />
      ) : (
        <Typography role="status">Loading configuration statistics…</Typography>
      )}
    </Stack>
  );
};
