import { Alert, Button } from "@mui/material";

export const ReportError = ({ report, retry }: { report: string; retry: () => void }) => (
  <Alert severity="warning" action={<Button onClick={retry}>Retry</Button>}>
    Could not load {report}.
  </Alert>
);
