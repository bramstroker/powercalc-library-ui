import CloseIcon from "@mui/icons-material/Close";
import DownloadIcon from "@mui/icons-material/Download";
import HomeIcon from "@mui/icons-material/Home";
import {
  Box,
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  Typography,
} from "@mui/material";
import { lazy, Suspense, useState } from "react";

import type { PowerProfile } from "../../types/PowerProfile";

export { buildSensorYaml, MY_HA_CONFIG_FLOW_URL } from "./profileSetupYaml";

const ProfileSetupDetails = lazy(() =>
  import("./ProfileSetupDetails").then((module) => ({ default: module.ProfileSetupDetails })),
);

export const ProfileSetup = ({
  profile,
  selected,
}: {
  profile: PowerProfile;
  selected?: string;
}) => {
  const [expanded, setExpanded] = useState(false);
  const [visited, setVisited] = useState(false);
  return (
    <Box data-testid="profile-setup">
      <Button
        variant="contained"
        startIcon={<HomeIcon />}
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
        <Dialog
          keepMounted
          fullWidth
          open={expanded}
          onClose={() => setExpanded(false)}
          aria-labelledby="setup-title"
        >
          <DialogTitle id="setup-title" sx={{ pr: 6 }}>
            Use in Home Assistant
            <IconButton
              aria-label="Close setup"
              onClick={() => setExpanded(false)}
              sx={{ position: "absolute", top: 10, right: 10 }}
            >
              <CloseIcon />
            </IconButton>
          </DialogTitle>
          <DialogContent data-testid="setup-instructions">
            <Suspense fallback={<Typography role="status">Loading setup instructions…</Typography>}>
              <ProfileSetupDetails
                key={selected}
                profile={profile}
                expanded={expanded}
                selected={selected}
              />
            </Suspense>
            <Button
              sx={{ mt: 2 }}
              variant="outlined"
              startIcon={<DownloadIcon />}
              href="https://my.home-assistant.io/redirect/marketplace_repository/?owner=bramstroker&repository=homeassistant-powercalc&category=integration"
              target="_blank"
              rel="noopener noreferrer"
            >
              Install Powercalc
            </Button>
          </DialogContent>
        </Dialog>
      )}
    </Box>
  );
};
