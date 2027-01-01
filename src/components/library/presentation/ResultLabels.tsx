import { Chip, Typography } from "@mui/material";

import type { PowerProfile } from "../../../types/PowerProfile";
import type { IdentifierMatch } from "../../../utils/libraryFiltering";

export type LibraryResult = PowerProfile & { match?: IdentifierMatch };

const labels = {
  model: "Exact model ID",
  barcode: "Barcode match",
  alias: "Alias match",
};

export const MatchBadge = ({ match }: { match: IdentifierMatch }) => (
  <Chip
    size="small"
    variant="outlined"
    color={match === "model" ? "success" : "primary"}
    label={labels[match]}
    sx={{ fontSize: "0.6875rem", fontWeight: 600, height: 18 }}
  />
);

export const EstimatedStandby = ({ profile }: { profile: PowerProfile }) =>
  profile.standbyPowerEstimated && profile.standbyPower != null ? (
    <Typography component="span" variant="caption" color="text.secondary">
      {profile.standbyPower} W standby (estimated)
    </Typography>
  ) : null;
