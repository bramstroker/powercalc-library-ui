import { Box, Button, Paper, Stack, TextField, Typography, useTheme } from "@mui/material";
import { ScatterChart } from "@mui/x-charts/ScatterChart";
import { useMemo } from "react";

import type { ProfileStats } from "../../api/analytics.api";
import { useUrlSearchParams } from "../../hooks/useUrlSearchParams";
import { numberFormat } from "../../utils/formatters";
import { humanizeIdentifier } from "../../utils/profilePresentation";

import { formatAverage, profileSelection, sensorsPerInstallation } from "./profileRanks";

export type ProfilePoint = ProfileStats & { brand: string; deviceType: string };

type Props = {
  rows: ProfilePoint[];
  selected?: ProfilePoint;
  device: string;
  onSelect: (row?: ProfilePoint) => void;
  onDevice: (device: string) => void;
};

const label = (row: ProfilePoint) => `${row.brand} ${row.model}`;
const key = (row: ProfilePoint) => JSON.stringify([row.manufacturer, row.model]);

export const ProfileScatter = ({ rows, selected, device, onSelect, onDevice }: Props) => {
  const { searchParams, updateSearchParams } = useUrlSearchParams();
  const { minimum } = profileSelection(searchParams);
  const theme = useTheme();
  const palette = (theme.vars ?? theme).palette;
  const types = [...new Set(rows.map((row) => row.deviceType))].sort();
  const points = useMemo(
    () =>
      rows
        .filter(
          (row) => row.installation_count >= minimum && (!device || row.deviceType === device),
        )
        .sort((a, b) => label(a).localeCompare(label(b))),
    [device, rows, minimum],
  );
  const reach = points.toSorted((a, b) => b.installation_count - a.installation_count)[0];
  const intensity = points.toSorted(
    (a, b) => b.count / b.installation_count - a.count / a.installation_count,
  )[0];
  const cap = Math.max(minimum * 2, (reach?.installation_count ?? minimum) * 1.08);
  const ticks = [
    1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000, 100000,
  ].filter((n) => n >= minimum && n <= cap);
  const selectedIndex = selected ? points.indexOf(selected) : -1;
  return (
    <Paper
      component="section"
      aria-label="Profile reach and intensity"
      variant="outlined"
      sx={{ p: { xs: 1.5, sm: 2.5 }, mb: 3, borderRadius: 2 }}
    >
      <Stack direction="row" sx={{ alignItems: "center", flexWrap: "wrap", gap: 1.5, mb: 1 }}>
        <Typography variant="h6" component="h2" sx={{ mr: "auto" }}>
          Profile reach and intensity
        </Typography>
        <TextField
          select
          size="small"
          label="Device type"
          slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
          value={device}
          onChange={(event) => onDevice(event.target.value)}
          sx={{ width: { xs: "100%", sm: 200 } }}
        >
          <option value="">All device types</option>
          {types.map((type) => (
            <option key={type} value={type}>
              {humanizeIdentifier(type)}
            </option>
          ))}
        </TextField>
        <TextField
          select
          size="small"
          label="Select profile"
          slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
          value={selectedIndex < 0 ? "" : String(selectedIndex)}
          onChange={(event) =>
            onSelect(event.target.value === "" ? undefined : points[Number(event.target.value)])
          }
          sx={{ width: { xs: "100%", sm: 260 } }}
        >
          <option value="">All plotted profiles</option>
          {points.map((row, index) => (
            <option key={key(row)} value={index}>
              {label(row)}
            </option>
          ))}
        </TextField>
      </Stack>
      <Typography variant="body2" color="text.secondary">
        {points.length} profiles with at least {numberFormat.format(minimum)}{" "}
        {minimum === 1 ? "installation" : "installations"}. Select a point to filter the table. The
        horizontal axis uses a logarithmic scale.
      </Typography>
      {minimum > 1 && (
        <Button
          size="small"
          sx={{ textTransform: "none" }}
          onClick={() => updateSearchParams({ min: "1" })}
        >
          Include smaller profiles
        </Button>
      )}
      {points.length > 0 ? (
        <>
          <ScatterChart
            height={320}
            skipAnimation
            hideLegend
            grid={{ vertical: true, horizontal: true }}
            margin={{ top: 16, right: 24, left: 0, bottom: 12 }}
            xAxis={[
              {
                scaleType: "log",
                min: minimum * 0.92,
                max: cap,
                tickInterval: ticks,
                label: "Installations",
                valueFormatter: (n) => numberFormat.format(n),
              },
            ]}
            yAxis={[{ min: 0, label: "Sensors per installation", width: 62 }]}
            series={[
              {
                id: "models",
                markerSize: 4,
                highlightScope: { highlight: "item" },
                color: palette.primary.main,
                data: points.map((row) => ({
                  x: row.installation_count,
                  y: row.count / row.installation_count,
                  id: key(row),
                })),
                valueFormatter: (_, context) => {
                  const row = points[context.dataIndex];
                  return `${label(row)} · ${numberFormat.format(row.installation_count)} installations · ${formatAverage(sensorsPerInstallation(row))} sensors per installation`;
                },
              },
            ]}
            onItemClick={(_: unknown, item: { dataIndex: number }) =>
              onSelect(points[item.dataIndex])
            }
            highlightedItem={
              selectedIndex < 0 ? null : { seriesId: "models", dataIndex: selectedIndex }
            }
            sx={{
              "& .MuiScatterChart-marker": { opacity: 0.75, cursor: "pointer" },
              "& .MuiScatterChart-marker[data-highlighted]": {
                opacity: 1,
                stroke: palette.text.primary,
                strokeWidth: 2,
                fill: palette.secondary.main,
              },
            }}
          />
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 1 }}>
            {(
              [
                ["Widest reach", reach],
                ["Most sensors per installation", intensity],
              ] as const
            ).map(([title, row]) => (
              <Button
                key={title}
                variant="outlined"
                onClick={() => onSelect(row)}
                sx={{
                  display: "block",
                  textTransform: "none",
                  textAlign: "left",
                  overflowWrap: "anywhere",
                }}
              >
                <Typography
                  component="span"
                  variant="caption"
                  color="text.secondary"
                  sx={{ display: "block" }}
                >
                  {title}
                </Typography>
                {label(row)} ·{" "}
                {title === "Widest reach"
                  ? numberFormat.format(row.installation_count) + " installations"
                  : formatAverage(sensorsPerInstallation(row)) + " sensors per installation"}
              </Button>
            ))}
          </Box>
        </>
      ) : (
        <Typography sx={{ mt: 1 }}>No profiles meet these filters.</Typography>
      )}
      {selected && (
        <Stack
          direction="row"
          sx={{
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 1,
            mt: 1.5,
          }}
        >
          <Typography
            role="status"
            aria-label="Selected profile"
            variant="body2"
            sx={{ overflowWrap: "anywhere" }}
          >
            {label(selected)} · {humanizeIdentifier(selected.deviceType)} ·{" "}
            {numberFormat.format(selected.installation_count)} installations ·{" "}
            {formatAverage(sensorsPerInstallation(selected))} sensors per installation
          </Typography>
          <Button size="small" onClick={() => onSelect()} sx={{ textTransform: "none" }}>
            Clear selection
          </Button>
        </Stack>
      )}
    </Paper>
  );
};
