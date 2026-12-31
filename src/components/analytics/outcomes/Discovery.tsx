import { Button, Grid, Paper, Typography } from "@mui/material";
import { Link } from "react-router";

import { numberFormat } from "../../../utils/formatters";

import { type Counts, discoveryDimensions, discoveryPhases, matchStats, percent } from "./counts";
import { OutcomeCard } from "./OutcomeCard";
import { OutcomeReport } from "./OutcomeReport";

const outcomes = [
  ["already_known", "Already known", "primary.main"],
  ["flows_initiated", "New suggestions", "success.main"],
  ["no_profile_match", "No profile match", "warning.main"],
  ["no_model_info", "Missing model info", "info.main"],
  ["low_priority_integration", "Low priority", "grey.500"],
  ["errors", "Errors", "error.main"],
] as const;

const MatchRate = ({ counts }: { counts: Counts }) => {
  const { matched, assessed, rate } = matchStats(counts);
  return (
    <Typography variant="body2" sx={{ mt: 2 }}>
      <Typography component="span" variant="h5" sx={{ fontWeight: 700, display: "block" }}>
        {rate === null ? "—" : `${percent.format(rate)} match rate`}
      </Typography>
      {rate === null
        ? "No candidates assessed"
        : `${numberFormat.format(matched)} matches among ${numberFormat.format(assessed)} assessed candidates`}
    </Typography>
  );
};

export const Discovery = () => (
  <OutcomeReport
    title="Discovery"
    description="See how the last complete automatic scan handled each candidate. The same device can appear in more than one phase."
    dimensions={discoveryDimensions}
    example={
      import.meta.env.DEV
        ? {
            by_discovery_entity: {
              already_known: 1340,
              flows_initiated: 260,
              no_profile_match: 400,
              no_model_info: 250,
              low_priority_integration: 220,
              errors: 30,
            },
            by_discovery_device: {
              already_known: 430,
              flows_initiated: 170,
              no_profile_match: 400,
              no_model_info: 150,
              low_priority_integration: 32,
              errors: 18,
            },
            by_discovery_config_entry: {
              already_known: 245,
              flows_initiated: 35,
              no_profile_match: 120,
              no_model_info: 62,
              low_priority_integration: 15,
              errors: 3,
            },
            by_discovery_decision: { accepted: 457, ignored: 143 },
          }
        : undefined
    }
  >
    {(counts) => (
      <>
        <Grid container spacing={2}>
          {discoveryPhases.map(([key, title]) => (
            <Grid key={key} size={{ xs: 12, md: 4 }}>
              <OutcomeCard
                title={title}
                counts={counts[key]}
                categories={outcomes}
                unit="candidates"
                summary={<MatchRate counts={counts[key]} />}
              />
            </Grid>
          ))}
        </Grid>
        <Typography variant="body2" color="text.secondary">
          The match rate counts known profiles and new suggestions among candidates checked for a
          match. Excluded device types can count as unmatched. Each bar covers all candidates in
          that phase.
        </Typography>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 6 }}>
            <OutcomeCard
              title="Saved decisions"
              counts={counts.by_discovery_decision}
              unit="suggestions from current and earlier scans"
              categories={[
                ["accepted", "Accepted", "primary.main"],
                ["ignored", "Ignored", "grey.500"],
              ]}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, height: "100%" }}>
              <Typography component="h2" variant="h6" sx={{ fontWeight: 700 }}>
                Models without a match
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1, mb: 1 }}>
                The missing profiles report checks models against the current library and lists
                those reported by at least five installations.
              </Typography>
              <Button
                component={Link}
                to="/analytics/profiles?view=missing"
                sx={{ textTransform: "none" }}
              >
                View missing profiles
              </Button>
            </Paper>
          </Grid>
        </Grid>
      </>
    )}
  </OutcomeReport>
);
