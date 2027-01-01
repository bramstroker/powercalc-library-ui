import {
  Box,
  Button,
  Skeleton,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import { useState } from "react";

import { useUrlSearchParams } from "../../../hooks/useUrlSearchParams";
import { percent, TimeSeriesChart } from "../../shared/charts/TimeSeriesChart";
import { ReportError } from "../../shared/ReportError";
import { ReportPanel } from "../../shared/ReportPanel";

import { adoption, metricSlug, validRelease } from "./history";
import { useHistory } from "./HistoryChart";

const release = (s: string | null, fallback: string) => (s && validRelease(s) ? s : fallback);

const VersionForm = ({
  versions,
  apply,
}: {
  versions: string[];
  apply: (a: string, b: string) => void;
}) => {
  const [first, second] = versions;
  const [error, setError] = useState(false);
  return (
    <Stack
      component="form"
      direction={{ xs: "column", sm: "row" }}
      sx={{ gap: 1.5, mt: 2, mb: 1, alignItems: { sm: "start" } }}
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const a = String(data.get("release")).trim(),
          b = String(data.get("compare")).trim();
        if (!validRelease(a) || !validRelease(b) || a === b) {
          setError(true);
          return;
        }
        setError(false);
        apply(a, b);
      }}
    >
      <TextField name="release" label="Release" defaultValue={first} size="small" required />
      <TextField
        name="compare"
        label="Compare with"
        defaultValue={second}
        size="small"
        required
        error={error}
        helperText={error ? "Enter two distinct versions like v1.28.0 and v1.27.1." : undefined}
      />
      <Button type="submit" variant="contained">
        Compare
      </Button>
    </Stack>
  );
};

export const ReleaseComparison = ({ today }: { today: Date }) => {
  const { searchParams, updateSearchParams } = useUrlSearchParams();
  const length = searchParams.get("window") === "7" ? 7 : 31;
  const first = release(searchParams.get("release"), "v1.28.0");
  const second = release(searchParams.get("compare"), "v1.27.1");
  const versions = [
    first,
    first === second ? (first === "v1.27.1" ? "v1.28.0" : "v1.27.1") : second,
  ];
  const [total, ...results] = useHistory(
    ["marketplace_installs", ...versions.map((v) => "marketplace_version_" + metricSlug(v))],
    "day",
    today,
  );
  const rows = results.map((q, i) => ({
    label: versions[i],
    curve: adoption(q.data ?? [], total.data ?? [], today),
  }));
  const lines = rows.flatMap(({ label, curve }) => (curve ? [{ label, data: curve.values }] : []));
  const lastCommon =
    lines.length === 2
      ? lines[0].data
          .slice(0, length)
          .findLastIndex((n, i) => n !== null && lines[1].data[i] !== null)
      : -1;
  return (
    <ReportPanel title="Release adoption" sx={{ mb: 3 }}>
      <Typography variant="body2" color="text.secondary">
        Share of Marketplace installations on the same UTC day. D+0 is the first observation. Labels
        with and without a leading v are separate.
      </Typography>
      <VersionForm
        key={versions.join("/")}
        versions={versions}
        apply={(release, compare) => updateSearchParams({ release, compare })}
      />
      {total.isError ? (
        <ReportError report="Marketplace totals" retry={() => void total.refetch()} />
      ) : total.isPending ? (
        <Skeleton height={250} />
      ) : (
        <>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
              gap: 2,
              my: 2,
            }}
          >
            {rows.map(({ label, curve }, i) => (
              <Box key={label} sx={{ p: 1.5, bgcolor: "action.hover", borderRadius: 1 }}>
                {results[i].isError ? (
                  <ReportError report={label} retry={() => void results[i].refetch()} />
                ) : results[i].isPending ? (
                  <Skeleton />
                ) : !curve ? (
                  <Typography>No complete days for {label}.</Typography>
                ) : (
                  <>
                    <Typography variant="subtitle2">
                      {label} · first seen {curve.first}
                    </Typography>
                    <Stack direction="row" sx={{ gap: 2, flexWrap: "wrap", mt: 1 }}>
                      {[1, 7, 30].map((day) => (
                        <div key={day}>
                          <Typography variant="caption" color="text.secondary">
                            D+{day}
                          </Typography>
                          <Typography sx={{ fontWeight: 650 }}>
                            {percent(curve.values[day])}
                          </Typography>
                        </div>
                      ))}
                      {[50, 90].map((t) => {
                        const day = curve.values.findIndex((n) => n !== null && n >= t);
                        return (
                          <div key={t}>
                            <Typography variant="caption" color="text.secondary">
                              First ≥{t}%
                            </Typography>
                            <Typography sx={{ fontWeight: 650 }}>
                              {day < 0 ? "—" : "D+" + day}
                            </Typography>
                          </div>
                        );
                      })}
                    </Stack>
                  </>
                )}
              </Box>
            ))}
          </Box>
          {lines.some((l) => l.data.some((v) => v != null)) && (
            <>
              <Stack
                direction="row"
                sx={{
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 1.5,
                  mb: 1,
                }}
              >
                <ToggleButtonGroup
                  exclusive
                  size="small"
                  aria-label="Chart range"
                  value={length}
                  onChange={(_, v) => {
                    if (v) updateSearchParams({ window: v === 7 ? "7" : null });
                  }}
                >
                  <ToggleButton value={7}>First week</ToggleButton>
                  <ToggleButton value={31}>31 days</ToggleButton>
                </ToggleButtonGroup>
                {lastCommon >= 0 && (
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    D+{lastCommon} ·{" "}
                    {lines.map((l) => l.label + " " + percent(l.data[lastCommon])).join(" · ")}
                  </Typography>
                )}
              </Stack>
              <TimeSeriesChart
                title="Release adoption"
                percentages
                lines={lines.map((l) => ({ ...l, data: l.data.slice(0, length) }))}
                axis={Array.from({ length }, (_, i) => "D+" + i)}
              />
            </>
          )}
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            Milestones use the first 31 days and exclude today. A dash indicates missing data or a
            threshold that was never reached in that window.
          </Typography>
        </>
      )}
    </ReportPanel>
  );
};
