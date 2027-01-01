import CheckIcon from "@mui/icons-material/Check";
import CloseIcon from "@mui/icons-material/Close";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import DownloadIcon from "@mui/icons-material/Download";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  Link,
  MenuItem,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import { useState } from "react";

import { getFacetValues } from "../../utils/libraryFiltering";
import { HomeAssistantIcon } from "../shared/HomeAssistantIcon";

import type { SetupProps } from "./ProfileSetup";
import { buildSensorYaml, getExampleEntityId, MY_HA_CONFIG_FLOW_URL } from "./profileSetupYaml";
import { SetupCompatibility } from "./SetupCompatibility";

export const ProfileSetupDialog = ({
  expanded,
  onClose,
  ...props
}: SetupProps & { expanded: boolean; onClose: () => void }) => (
  <Dialog keepMounted fullWidth open={expanded} onClose={onClose} aria-labelledby="setup-title">
    <DialogTitle id="setup-title" sx={{ pr: 6 }}>
      Use in Home Assistant
      <IconButton
        aria-label="Close setup"
        onClick={onClose}
        sx={{ position: "absolute", top: 10, right: 10 }}
      >
        <CloseIcon />
      </IconButton>
    </DialogTitle>
    <DialogContent data-testid="setup-instructions">
      <ProfileSetupDetails key={props.selected} {...props} />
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
);

const ProfileSetupDetails = ({
  profile,
  selected,
  names: subProfileNames,
  loading: subProfilesPending,
  error: subProfilesError,
}: SetupProps) => {
  const [subProfile, setSubProfile] = useState(selected ?? "");
  const [copied, setCopied] = useState(false);
  const discoveryBy = profile.discoveryBy ?? "entity";
  const discovery = getFacetValues(profile, "discovery")[0];
  const exampleEntityId = getExampleEntityId(profile.deviceType);
  const yaml = buildSensorYaml({
    manufacturerDir: profile.manufacturer.dirName,
    modelId: profile.modelId,
    subProfile: subProfile || undefined,
    entityId: exampleEntityId,
  });

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(yaml);
      setCopied(true);
      setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch {
      // Clipboard access can be denied; the snippet is selectable either way.
    }
  };

  const manualSetup = (
    <>
      <Stack direction={{ xs: "column", sm: "row" }} sx={{ alignItems: { sm: "center" }, gap: 2 }}>
        <Box sx={{ flexGrow: 1 }}>
          <Typography component="h3" variant="subtitle2" sx={{ fontWeight: 700 }}>
            Through the interface{" "}
            <Typography component="span" variant="body2" color="text.secondary">
              (recommended)
            </Typography>
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Start the Powercalc config flow, choose <strong>Virtual power (library)</strong>, and
            pick <strong>{profile.manufacturer.fullName}</strong> →{" "}
            <strong>{profile.modelId}</strong>.
          </Typography>
        </Box>

        <Button
          variant="contained"
          startIcon={<HomeAssistantIcon />}
          href={MY_HA_CONFIG_FLOW_URL}
          target="_blank"
          rel="noopener noreferrer"
          sx={{ flexShrink: 0, alignSelf: { xs: "flex-start", sm: "center" } }}
        >
          Open in Home Assistant
        </Button>
      </Stack>

      <Accordion
        disableGutters
        elevation={0}
        sx={{ mt: 1, backgroundColor: "transparent", "&:before": { display: "none" } }}
      >
        <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={{ px: 0 }}>
          <Typography component="h3" variant="subtitle2" sx={{ fontWeight: 700 }}>
            Or configure with YAML
          </Typography>
        </AccordionSummary>
        <AccordionDetails sx={{ px: 0, pt: 0 }}>
          <Stack
            direction={{ xs: "column", sm: "row" }}
            sx={{ alignItems: { sm: "center" }, gap: 1, mb: 1.5 }}
          >
            <Typography variant="body2" color="text.secondary" sx={{ flexGrow: 1 }}>
              Add this to your <code>configuration.yaml</code>, replacing{" "}
              <code>{exampleEntityId}</code> with an entity ID from your device.
            </Typography>

            {profile.subProfileCount > 0 && (
              <TextField
                select
                size="small"
                label="Sub profile"
                value={subProfilesPending ? "" : subProfile}
                disabled={subProfilesPending || subProfilesError}
                helperText={
                  subProfilesPending
                    ? "Loading sub profiles…"
                    : subProfilesError
                      ? "Could not load sub profiles"
                      : undefined
                }
                onChange={(event) => {
                  setSubProfile(event.target.value);
                }}
                sx={{ minWidth: 180 }}
              >
                <MenuItem value="">None</MenuItem>
                {subProfileNames.map((name) => (
                  <MenuItem key={name} value={name}>
                    {name}
                  </MenuItem>
                ))}
              </TextField>
            )}

            <Tooltip title={copied ? "Copied" : "Copy YAML"}>
              <Button
                size="small"
                variant="outlined"
                startIcon={copied ? <CheckIcon /> : <ContentCopyIcon />}
                onClick={() => {
                  void handleCopy();
                }}
              >
                {copied ? "Copied" : "Copy"}
              </Button>
            </Tooltip>
          </Stack>

          <Box
            component="pre"
            sx={{
              m: 0,
              p: 1.5,
              borderRadius: 1,
              overflowX: "auto",
              fontSize: "0.8125rem",
              backgroundColor: (theme) => theme.palette.action.hover,
            }}
          >
            <code>{yaml}</code>
          </Box>
        </AccordionDetails>
      </Accordion>

      <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1 }}>
        <Link
          href="https://docs.powercalc.nl/sensor-types/virtual-power-library/"
          target="_blank"
          rel="noopener noreferrer"
        >
          Library sensor documentation
        </Link>
      </Typography>
    </>
  );

  return (
    <>
      <SetupCompatibility
        minVersion={profile.minVersion}
        compatibleIntegrations={profile.compatibleIntegrations}
      />
      {discovery !== "automatic" ? (
        <>
          <Alert severity="info" variant="outlined" sx={{ mb: 2 }}>
            {discovery === "manual"
              ? "Automatic discovery is not available for this profile."
              : "This profile’s discovery method is unknown."}{" "}
            Set it up manually using one of the options below.
          </Alert>
          {manualSetup}
        </>
      ) : (
        <>
          <Alert severity="info" variant="outlined">
            With a compatible setup, Powercalc can discover this model automatically (by{" "}
            {discoveryBy.replace("_", " ")}). Look for a discovery prompt in Home Assistant and
            accept it to create the sensors.{" "}
            <Link
              href="https://docs.powercalc.nl/library/discovery/"
              target="_blank"
              rel="noopener noreferrer"
            >
              About discovery
            </Link>
          </Alert>
          <Box
            component="details"
            sx={{
              mt: 1,
              typography: "body2",
              "& summary": { cursor: "pointer", py: 1, fontWeight: 600 },
            }}
          >
            <summary>Device not discovered?</summary>
            Check that automatic discovery is enabled in Powercalc. In Home Assistant, go to
            <strong> Settings → Devices &amp; services → Devices</strong> and compare the
            manufacturer and model with {profile.manufacturer.fullName} {profile.modelId}
            {profile.aliases.length > 0 ? " or one of its listed aliases" : ""}.
            {discoveryBy === "entity" &&
              " Check that the device has an enabled entity in Home Assistant."}{" "}
            If the device reports a generic or different model, select the profile manually below.
          </Box>

          <Accordion
            disableGutters
            elevation={0}
            sx={{ mt: 1, backgroundColor: "transparent", "&:before": { display: "none" } }}
          >
            <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={{ px: 0 }}>
              <Typography component="h3" variant="subtitle2" sx={{ fontWeight: 700 }}>
                Set up manually instead
              </Typography>
            </AccordionSummary>
            <AccordionDetails sx={{ px: 0, pt: 0 }}>{manualSetup}</AccordionDetails>
          </Accordion>
        </>
      )}
    </>
  );
};
