import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { useState } from "react";

import { SITE_URL } from "../../config/site";
import type { PowerProfile } from "../../types/PowerProfile";
import { profilePath } from "../../utils/urlSlugs.mjs";

const repository = "https://github.com/bramstroker/homeassistant-powercalc";
const measurements = "Share new measurements";
const topics = [
  "Incorrect power consumption",
  "Missing model alias",
  "Incorrect device information",
  "Automatic discovery failed",
  measurements,
];

type Props = { profile: PowerProfile; variant?: string };

export const ProfileFeedback = (props: Props) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outlined" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        Report a profile issue
      </Button>
      {open && <FeedbackDialog {...props} onClose={() => setOpen(false)} />}
    </>
  );
};

const FeedbackDialog = ({ profile, variant, onClose }: Props & { onClose: () => void }) => {
  const [topic, setTopic] = useState(topics[0]);
  const [status, setStatus] = useState("");
  const { manufacturer, modelId, standbyPower, standbyPowerEstimated } = profile;
  const device = manufacturer.fullName + " " + modelId;
  const url = new URL(profilePath(manufacturer.dirName, modelId), SITE_URL);
  if (variant) url.searchParams.set("variant", variant);
  const title = device + " · " + topic;
  const details = [
    title,
    url.href,
    variant && "Subprofile: " + variant,
    "Strategy: " + profile.calculationStrategy,
    standbyPower != null &&
      `Standby: ${standbyPower} W${standbyPowerEstimated ? " (estimated)" : ""}`,
    profile.measureDevice && "Meter: " + profile.measureDevice,
  ]
    .filter(Boolean)
    .join("\n");

  // The upstream bug form has no field ID for the description. Keep the text selectable too.
  const share = topic === measurements;
  const href = share
    ? repository + "/discussions/categories/finished-measurements"
    : repository + "/issues/new?" + new URLSearchParams({ template: "bug.yml", title });

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(details);
      setStatus("Profile details copied.");
    } catch {
      setStatus("Select and copy the profile details above.");
    }
  };

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm" aria-labelledby="feedback-title">
      <DialogTitle id="feedback-title">Report a profile issue</DialogTitle>
      <DialogContent>
        <Stack sx={{ gap: 2, pt: 1 }}>
          <TextField
            select
            label="Topic"
            value={topic}
            slotProps={{ select: { native: true } }}
            onChange={(event) => {
              setTopic(event.target.value);
              setStatus("");
            }}
          >
            {topics.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </TextField>
          <Typography variant="body2">
            {share
              ? "Start a discussion in Finished measurements on GitHub. Include the profile details, your meter and the readings you recorded."
              : "Copy the details below into the issue description on GitHub. Explain what you observed and what you expected."}{" "}
            Review your report for private information before posting.
          </Typography>
          <TextField
            label="Profile details"
            multiline
            value={details}
            slotProps={{ input: { readOnly: true } }}
          />
          <Stack direction="row" sx={{ alignItems: "center", flexWrap: "wrap", gap: 1 }}>
            <Button onClick={() => void copy()}>Copy profile details</Button>
            <Typography role="status" variant="caption">
              {status}
            </Typography>
          </Stack>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ flexWrap: "wrap", gap: 1 }}>
        <Button onClick={onClose}>Cancel</Button>
        <Button
          variant="contained"
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          endIcon={<OpenInNewIcon />}
        >
          {share ? "Open discussions" : "Continue on GitHub"}
        </Button>
      </DialogActions>
    </Dialog>
  );
};
