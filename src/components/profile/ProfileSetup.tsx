import { Box, Button, Typography } from "@mui/material";
import { lazy, Suspense, useState } from "react";

import type { PowerProfile } from "../../types/PowerProfile";
import { HomeAssistantIcon } from "../shared/HomeAssistantIcon";

const ProfileSetupDialog = lazy(() =>
  import("./ProfileSetupDetails").then((module) => ({ default: module.ProfileSetupDialog })),
);

export type SetupProps = {
  profile: PowerProfile;
  selected?: string;
  names: string[];
  loading: boolean;
  error: boolean;
};

export const ProfileSetup = (props: SetupProps) => {
  const [expanded, setExpanded] = useState(false);
  const [visited, setVisited] = useState(false);
  return (
    <Box data-testid="profile-setup">
      <Button
        variant="contained"
        startIcon={<HomeAssistantIcon />}
        aria-haspopup="dialog"
        sx={{ minHeight: 44 }}
        onClick={() => {
          setVisited(true);
          setExpanded(true);
        }}
      >
        Use in Home Assistant
      </Button>
      {visited && (
        <Suspense
          fallback={
            <Typography role="status" sx={{ position: "absolute" }}>
              Loading setup instructions…
            </Typography>
          }
        >
          <ProfileSetupDialog {...props} expanded={expanded} onClose={() => setExpanded(false)} />
        </Suspense>
      )}
    </Box>
  );
};
