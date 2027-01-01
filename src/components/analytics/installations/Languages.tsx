import { FormControlLabel, Switch, Typography } from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { languagesQuery } from "../../../queries/analytics.query";
import { ReportError } from "../../shared/ReportError";

import { rankedLanguages } from "./breakdowns";
import { InstallationDistribution } from "./InstallationDistribution";

export const Languages = () => {
  const { data, isError, refetch } = useQuery(languagesQuery());
  const [combine, setCombine] = useState(true);
  return (
    <InstallationDistribution
      title="Installations by language"
      description="Language configured in Home Assistant. Each installation counts once."
      dialogColumn="Language"
      action={
        <FormControlLabel
          sx={{ mr: 0, "& .MuiFormControlLabel-label": { typography: "body2" } }}
          control={
            <Switch
              size="small"
              checked={combine}
              onChange={(event) => setCombine(event.target.checked)}
            />
          }
          label="Combine variants"
        />
      }
      limit={5}
      rows={rankedLanguages(data ?? [], combine)}
      empty={
        data ? (
          <Typography>No language data available.</Typography>
        ) : isError ? (
          <ReportError report="languages" retry={() => void refetch()} />
        ) : (
          <Typography role="status">Loading languages…</Typography>
        )
      }
    />
  );
};
