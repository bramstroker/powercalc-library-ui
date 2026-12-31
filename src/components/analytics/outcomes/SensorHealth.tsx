import { FormControlLabel, Grid, Paper, Stack, Switch, Typography } from "@mui/material";
import { useState } from "react";

import { numberFormat } from "../../../utils/formatters";
import { humanizeIdentifier } from "../../../utils/profilePresentation";
import { DistributionBars } from "../DistributionBars";

import { type Counts, healthDimensions } from "./counts";
import { OutcomeCard } from "./OutcomeCard";
import { OutcomeReport } from "./OutcomeReport";

const states = [
  ["available", "Available", "success.main"],
  ["unavailable", "Unavailable", "error.main"],
  ["unknown", "Unknown", "warning.main"],
  ["missing", "Missing", "primary.main"],
] as const;

const configurationLabels = new Map([
  ["setup_error", "Setup error"],
  ["migration_error", "Migration error"],
  ["setup_retry", "Waiting for retry"],
  ["failed_unload", "Unload failed"],
  ["not_loaded", "Not loaded"],
  ["loaded", "Loaded"],
  ["setup_in_progress", "Setting up"],
  ["unload_in_progress", "Unloading"],
]);

const HealthRanking = ({
  title,
  counts,
  configuration = false,
}: {
  title: string;
  counts?: Counts;
  configuration?: boolean;
}) => {
  const [all, setAll] = useState(false);
  const rows = Object.entries(counts ?? {})
    .filter(([id]) => !configuration || all || id !== "loaded")
    .sort((a, b) => b[1] - a[1])
    .map(([id, value]) => ({
      id,
      label: configuration
        ? (configurationLabels.get(id) ?? humanizeIdentifier(id))
        : humanizeIdentifier(id),
      value,
      primary: numberFormat.format(value),
    }));
  return (
    <Paper
      component="section"
      aria-label={title}
      variant="outlined"
      sx={{ p: 2, borderRadius: 2, height: "100%" }}
    >
      <Stack
        direction="row"
        sx={{ alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", mb: 1.5 }}
      >
        <Typography component="h2" variant="h6" sx={{ fontWeight: 700 }}>
          {title}
        </Typography>
        {configuration && counts?.loaded && (
          <FormControlLabel
            sx={{ mr: 0, "& .MuiFormControlLabel-label": { typography: "body2" } }}
            control={
              <Switch
                size="small"
                checked={all}
                onChange={(event) => setAll(event.target.checked)}
              />
            }
            label="Include loaded"
          />
        )}
      </Stack>
      {rows.length ? (
        <DistributionBars
          title={title}
          unit={configuration ? "entries" : "repairs"}
          max={rows[0].value}
          rows={rows}
        />
      ) : (
        <Typography color="text.secondary" variant="body2">
          {configuration && counts?.loaded
            ? "All reported entries are loaded."
            : "No counts reported yet."}
        </Typography>
      )}
    </Paper>
  );
};

export const SensorHealth = () => (
  <OutcomeReport
    title="Sensor health"
    description="Check the latest state of loaded Powercalc sensors and their primary sources. A snapshot cannot tell how long a problem lasted."
    dimensions={healthDimensions}
    example={
      import.meta.env.DEV
        ? {
            by_sensor_state: { available: 18470, unavailable: 613, unknown: 319, missing: 98 },
            by_source_state: { available: 7230, unavailable: 458, unknown: 221, missing: 91 },
            by_config_entry_state: {
              loaded: 4270,
              setup_error: 53,
              migration_error: 8,
              setup_retry: 26,
              not_loaded: 7,
              failed_unload: 3,
              setup_in_progress: 2,
              unload_in_progress: 1,
            },
            by_repair_type: { missing_entity: 65, missing_profile: 24, invalid_configuration: 18 },
            by_profile_download: { success: 1932, fallback: 52, failed: 16 },
          }
        : undefined
    }
  >
    {(counts) => (
      <>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 6 }}>
            <OutcomeCard
              title="Loaded sensors"
              unit="sensors"
              counts={counts.by_sensor_state}
              categories={states}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <OutcomeCard
              title="Primary sources"
              unit="source references"
              counts={counts.by_source_state}
              categories={states}
            />
          </Grid>
        </Grid>
        <Typography color="text.secondary" variant="body2">
          A shared source counts once per sensor using it. A registered entity without a state is
          unavailable. An entity with neither a state nor a registry entry is missing.
        </Typography>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 6 }}>
            <HealthRanking
              title="Configuration entries"
              counts={counts.by_config_entry_state}
              configuration
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <HealthRanking title="Open repairs" counts={counts.by_repair_type} />
          </Grid>
        </Grid>
        <Typography color="text.secondary" variant="body2">
          Each ranking scales to its largest visible count. Repairs exclude dismissed and hidden
          issues.
        </Typography>
        <OutcomeCard
          title="Profile downloads"
          unit="operations"
          counts={counts.by_profile_download}
          categories={[
            ["success", "Succeeded", "success.main"],
            ["fallback", "Used local copy", "warning.main"],
            ["failed", "Failed without a usable copy", "error.main"],
          ]}
        />
        <Typography color="text.secondary" variant="body2">
          Retries count as one operation. Each installation reports downloads since its previous
          successful submission or restart, whichever came later.
        </Typography>
      </>
    )}
  </OutcomeReport>
);
