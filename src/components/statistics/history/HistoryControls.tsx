import { MenuItem, TextField } from "@mui/material";

export const PeriodSelect = ({
  years,
  value,
  onChange,
  includeDays = false,
}: {
  years: string[];
  value: string;
  onChange: (period: string) => void;
  includeDays?: boolean;
}) => (
  <TextField
    select
    size="small"
    label="Period"
    value={value}
    sx={{ minWidth: 202 }}
    onChange={(e) => onChange(e.target.value)}
  >
    {includeDays && <MenuItem value="90d">Last 90 full days</MenuItem>}
    <MenuItem value="recent">Last 12 full months</MenuItem>
    <MenuItem value="all">All history</MenuItem>
    {years.map((y) => (
      <MenuItem key={y} value={y}>
        {y}
      </MenuItem>
    ))}
  </TextField>
);

export const ResultsSelect = ({
  limit,
  setLimit,
}: {
  limit: number;
  setLimit: (limit: number) => void;
}) => (
  <TextField
    select
    label="Show"
    size="small"
    value={limit}
    sx={{ minWidth: 125 }}
    onChange={(e) => setLimit(Number(e.target.value))}
  >
    <MenuItem value={10}>10 results</MenuItem>
    <MenuItem value={25}>25 results</MenuItem>
    <MenuItem value={0}>All results</MenuItem>
  </TextField>
);
