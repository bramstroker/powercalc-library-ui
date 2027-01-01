import { Box, Typography } from "@mui/material";

import type { PowerProfile } from "../../types/PowerProfile";
import { integrationLabel } from "../../utils/integrationLabel";

type Props = Pick<PowerProfile, "minVersion" | "compatibleIntegrations">;

export const SetupCompatibility = ({ minVersion, compatibleIntegrations }: Props) => {
  if (!minVersion && !compatibleIntegrations.length) return null;

  const integrations = new Intl.ListFormat("en", { type: "disjunction" }).format(
    compatibleIntegrations.map(integrationLabel),
  );

  return (
    <Box sx={{ mb: 2 }}>
      <Typography component="h3" variant="subtitle2" sx={{ fontWeight: 700, mb: 0.75 }}>
        Profile compatibility
      </Typography>
      <Typography
        component="ul"
        variant="body2"
        sx={{ m: 0, pl: 2.5, overflowWrap: "anywhere", "& li + li": { mt: 0.5 } }}
      >
        {minVersion && (
          <li>
            Requires <strong>Powercalc {minVersion}</strong> or later.
          </li>
        )}
        {integrations && (
          <li>
            Compatible with <strong>{integrations}</strong>.
          </li>
        )}
      </Typography>
    </Box>
  );
};
