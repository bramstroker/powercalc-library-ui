import { Link, MenuItem, TextField, Typography } from "@mui/material";
import { Link as RouterLink } from "react-router";

import type { ProfileStats } from "../../api/analytics.api";
import { useUrlSearchParams } from "../../hooks/useUrlSearchParams";
import { profilePath } from "../../utils/urlSlugs.mjs";
import { ReportPanel } from "../shared/ReportPanel";

import {
  formatAverage,
  minimums,
  profileMetrics,
  profileSelection,
  rankProfiles,
} from "./profileRanks";
import { RankedBars } from "./RankedBars";

type Props = { rows: ProfileStats[]; names: Record<string, string> };

export const ProfileRanking = ({ rows, names }: Props) => {
  const { searchParams, updateSearchParams } = useUrlSearchParams();
  const { metric, minimum } = profileSelection(searchParams);
  const ranked = rankProfiles(rows, metric, minimum);
  const top = ranked.slice(0, 8);
  return (
    <ReportPanel
      title="Top profiles"
      sx={{ mb: 3 }}
      actions={
        <>
          <TextField
            select
            size="small"
            label="Rank by"
            value={metric}
            sx={{ width: { xs: "100%", sm: 232 } }}
            onChange={(event) =>
              updateSearchParams({
                rank: event.target.value === "installations" ? null : event.target.value,
              })
            }
          >
            {Object.entries(profileMetrics).map(([key, label]) => (
              <MenuItem key={key} value={key}>
                {label}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            size="small"
            label="Minimum installations"
            value={minimum}
            sx={{ width: { xs: "100%", sm: 200 } }}
            onChange={(event) =>
              updateSearchParams({
                manufacturer: null,
                model: null,
                page: null,
                min: Number(event.target.value) === 100 ? null : event.target.value,
              })
            }
          >
            {minimums.map((n) => (
              <MenuItem key={n} value={n}>
                {n}
              </MenuItem>
            ))}
          </TextField>
        </>
      }
    >
      <Typography role="status" variant="body2" color="text.secondary" sx={{ mb: 1 }}>
        {top.length
          ? `Showing ${top.length} of ${ranked.length.toLocaleString()} qualifying profiles.`
          : "No profiles meet this minimum. Try a lower value."}
        {metric === "average" && " Each average includes only installations using that profile."}
      </Typography>
      <RankedBars
        title={`Top profiles by ${profileMetrics[metric].toLowerCase()}`}
        rows={top.map(({ row, value }) => ({
          id: row.manufacturer + ":" + row.model,
          label: (
            <Link
              component={RouterLink}
              to={profilePath(row.manufacturer, row.model)}
              underline="hover"
              sx={{ display: "inline-block", py: 0.25 }}
            >
              {Object.hasOwn(names, row.manufacturer) ? names[row.manufacturer] : row.manufacturer}{" "}
              <strong>{row.model}</strong>
            </Link>
          ),
          value,
          formatted: metric === "average" ? formatAverage(value) : value.toLocaleString(),
        }))}
      />
    </ReportPanel>
  );
};
