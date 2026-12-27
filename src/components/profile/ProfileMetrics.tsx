import CloseIcon from "@mui/icons-material/Close";
import PeopleIcon from "@mui/icons-material/People";
import { Button, Dialog, DialogContent, DialogTitle, IconButton } from "@mui/material";
import { useState } from "react";
import { Link } from "react-router";

import type { Summary } from "../../api/analytics.api";
import type { PowerProfile } from "../../types/PowerProfile";
import { numberFormat } from "../../utils/formatters";

export const ProfileMetrics = ({
  profile,
  summary,
}: {
  profile: PowerProfile;
  summary: Summary;
}) => {
  const [open, setOpen] = useState(false);
  const { installationCount, deviceCount, percentage, available } = profile.usageStats;
  return (
    <section className="pc-community" id="community" aria-labelledby="usage-heading">
      <div className="pc-line">
        <h2 id="usage-heading">
          <PeopleIcon fontSize="small" /> Community usage
        </h2>
        <Link to="/analytics/profiles">All profiles →</Link>
      </div>
      {available === false ? (
        <p>Usage statistics unavailable</p>
      ) : installationCount > 0 ? (
        <>
          <div className="pc-counts">
            <div>
              <strong>{numberFormat.format(installationCount)}</strong>{" "}
              {installationCount === 1 ? "installation" : "installations"}
            </div>
            <div>
              <strong>{numberFormat.format(deviceCount)}</strong>{" "}
              {deviceCount === 1 ? "sensor" : "sensors"}
            </div>
          </div>
          {summary.sampled_installations > 0 && (
            <p>
              {percentage}% of {numberFormat.format(summary.sampled_installations)} opted-in
              installations use this profile.
            </p>
          )}
        </>
      ) : (
        <p>No opted-in usage yet</p>
      )}
      <button
        type="button"
        className="pc-invite"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        How to opt in to analytics →
      </button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        aria-labelledby="analytics-heading"
        maxWidth="xs"
      >
        <DialogTitle id="analytics-heading" sx={{ pr: 6 }}>
          Contribute to Powercalc analytics
          <IconButton
            aria-label="Close"
            sx={{ position: "absolute", top: 10, right: 10 }}
            onClick={() => setOpen(false)}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          <p>
            Sharing which profiles you use helps us choose devices to test and improve. Analytics is
            optional and applies to your whole Powercalc installation. You can turn it off at any
            time.
          </p>
          <p>
            Powercalc sends usage counts, software versions and a generated installation ID. Your
            device names and power readings stay in Home Assistant.
          </p>
          <a
            href="https://docs.powercalc.nl/misc/analytics/"
            target="_blank"
            rel="noopener noreferrer"
          >
            See what is shared ↗
          </a>
          <ol>
            <li>
              Open Powercalc and select the gear next to <b>Global configuration</b>.
            </li>
            <li>
              Under <b>Basic options</b>, expand <b>Advanced</b>.
            </li>
            <li>
              Turn on <b>Enable anonymous analytics</b> and save.
            </li>
          </ol>
          <Button
            variant="contained"
            href="https://my.home-assistant.io/redirect/integration/?domain=powercalc"
            target="_blank"
            rel="noopener noreferrer"
          >
            Open Powercalc in Home Assistant ↗
          </Button>
          <details style={{ marginTop: 16 }}>
            <summary>Configure with YAML</summary>
            <pre>{"powercalc:\n  enable_analytics: true"}</pre>
          </details>
        </DialogContent>
      </Dialog>
    </section>
  );
};
