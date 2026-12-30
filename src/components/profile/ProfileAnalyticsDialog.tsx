import CloseIcon from "@mui/icons-material/Close";
import { Button, Dialog, DialogContent, DialogTitle, IconButton } from "@mui/material";

export const ProfileAnalyticsDialog = ({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) => (
  <Dialog open={open} onClose={onClose} aria-labelledby="analytics-heading" maxWidth="xs">
    <DialogTitle id="analytics-heading" sx={{ pr: 6 }}>
      Contribute to Powercalc analytics
      <IconButton
        aria-label="Close"
        sx={{ position: "absolute", top: 10, right: 10 }}
        onClick={onClose}
      >
        <CloseIcon />
      </IconButton>
    </DialogTitle>
    <DialogContent>
      <p>
        Sharing which profiles you use helps us choose devices to test and improve. Analytics is
        optional and applies to your whole Powercalc installation. You can turn it off at any time.
      </p>
      <p>
        Powercalc sends usage counts, software versions and a generated installation ID. Your device
        names and power readings stay in Home Assistant.
      </p>
      <a href="https://docs.powercalc.nl/misc/analytics/" target="_blank" rel="noopener noreferrer">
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
);
