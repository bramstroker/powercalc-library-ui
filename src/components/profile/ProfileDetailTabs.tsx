import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import { Alert, CircularProgress, IconButton, Link, Paper, Stack, Tooltip } from "@mui/material";
import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid";
import Typography from "@mui/material/Typography";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link as RouterLink } from "react-router";

import { plotsFromDownloadLinks } from "../../api/profileDetails.api";
import { profileJsonQuery, graphFilesQuery } from "../../queries/profileDetails.query";
import { DeviceType } from "../../types/DeviceType";
import type { PowerProfile } from "../../types/PowerProfile";

import { variantFiles } from "./lightCurves";
import { Plot } from "./Plot";
import { PowerChart, LightChart } from "./PowerChart";
import type { Sample } from "./powerStates";
import type { ChartControls } from "./profileScenario";

const LoadingDetails = () => (
  <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", py: 2 }}>
    <CircularProgress size={22} />
    <Typography color="text.secondary">Loading profile details…</Typography>
  </Stack>
);

const DetailsError = () => (
  <Alert severity="error">The profile details could not be loaded. Please try again.</Alert>
);

export const ProfileJsonTab = ({
  profile,
  variant,
  name,
}: {
  profile: PowerProfile;
  variant?: Record<string, unknown>;
  name?: string;
}) => {
  const { data: rawJson, isPending, isError } = useQuery(profileJsonQuery(profile));

  if (isPending) return <LoadingDetails />;
  if (isError) return <DetailsError />;

  return (
    <Stack spacing={2}>
      <Typography variant="body2" color="text.secondary">
        These are the raw profile settings.{" "}
        <Link component={RouterLink} to="/developers#api-examples">
          Try a device API request
        </Link>{" "}
        to see how to retrieve model details and power readings.
      </Typography>
      {variant && (
        <>
          <h2>{name}</h2>
          <JsonBlock key={name} rawJson={variant} />
          <h2>Base profile</h2>
        </>
      )}
      <JsonBlock rawJson={rawJson} />
    </Stack>
  );
};
const JsonBlock = ({ rawJson }: { rawJson: Record<string, unknown> }) => {
  const [copySuccess, setCopySuccess] = useState(false);
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(rawJson, null, 2));
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    } catch (error) {
      console.error("Failed to copy text: ", error);
    }
  };

  return (
    <Paper sx={{ p: 2, position: "relative" }}>
      <Box sx={{ position: "absolute", top: 8, right: 8, zIndex: 1 }}>
        <Tooltip title={copySuccess ? "Copied!" : "Copy to clipboard"} arrow>
          <IconButton
            onClick={() => void handleCopy()}
            size="small"
            color={copySuccess ? "success" : "default"}
          >
            <ContentCopyIcon />
          </IconButton>
        </Tooltip>
      </Box>
      <Box component="pre" sx={{ m: 0, overflow: "auto" }}>
        {JSON.stringify(rawJson, null, 2)}
      </Box>
    </Paper>
  );
};

export const ProfilePlotsTab = ({
  profile,
  subProfile,
  points,
  controls,
  axis: scenarioAxis,
}: {
  axis?: string;
  controls?: ChartControls;
  profile: PowerProfile;
  subProfile?: string;
  points: Sample[];
}) => {
  const { data = [], isPending, isError } = useQuery(graphFilesQuery(profile));
  const [expanded, setExpanded] = useState(false);
  const files = variantFiles(data, subProfile);
  const plots = plotsFromDownloadLinks(files);
  const type = profile.deviceType;
  const axis =
    scenarioAxis ??
    (type === DeviceType.FAN
      ? "Fan speed"
      : type === DeviceType.SMART_SPEAKER || type === DeviceType.TELEVISION
        ? "Volume"
        : type === DeviceType.VACUUM_ROBOT || type === DeviceType.LAWN_MOWER_ROBOT
          ? "Battery level"
          : null);
  const linear = axis && points.length >= 2;
  const lut = files.some((f) => /^(hs|brightness|color_temp|effect)\.csv(\.gz)?$/u.test(f.path));
  const originals = (
    <Grid container spacing={1} sx={{ width: "100%" }}>
      {plots.map((plot) => (
        <Grid key={plot.url} size={{ xs: 12, md: plots.length > 1 ? 6 : 12 }}>
          <Plot link={plot} />
        </Grid>
      ))}
    </Grid>
  );
  return (
    <>
      {linear && (
        <PowerChart curves={[{ name: axis, samples: points }]} axis={axis} controls={controls} />
      )}
      {lut && <LightChart files={files} controls={controls} />}
      {isPending ? (
        <LoadingDetails />
      ) : isError ? (
        <DetailsError />
      ) : plots.length ? (
        linear || lut ? (
          <details className="pc-originals" onToggle={(e) => setExpanded(e.currentTarget.open)}>
            <summary>Original graphs ({plots.length})</summary>
            {expanded && originals}
          </details>
        ) : (
          originals
        )
      ) : (
        !linear &&
        !lut && (
          <Typography color="text.secondary">No graphs are available for this profile.</Typography>
        )
      )}
    </>
  );
};
