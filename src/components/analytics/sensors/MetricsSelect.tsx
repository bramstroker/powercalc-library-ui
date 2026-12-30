import type { SelectChangeEvent, FormControlProps, SelectProps } from "@mui/material";
import { FormControl, InputLabel, Select, MenuItem } from "@mui/material";

import type { MetricKey } from "./sensorMetric";

export interface MetricOption {
  label: string;
  value: MetricKey;
}

export const DEFAULT_METRIC_OPTIONS: ReadonlyArray<MetricOption> = [
  { label: "Sensors", value: "count" },
  { label: "Installations", value: "installation_count" },
  { label: "Share of installations", value: "percentage" },
];

export interface MetricsSelectProps {
  value: MetricKey;
  onChange: (value: MetricKey) => void;
  options?: ReadonlyArray<MetricOption>;
  formControlProps?: FormControlProps;
  selectProps?: Omit<SelectProps<MetricKey>, "value" | "onChange" | "label" | "labelId">;
  label?: string;
}

export const MetricsSelect = ({
  value,
  onChange,
  options = DEFAULT_METRIC_OPTIONS,
  formControlProps = { size: "small", sx: { minWidth: 220 } },
  selectProps,
  label = "Metric",
}: MetricsSelectProps) => {
  const labelId = "metric-select-label";

  const handleChange = (event: SelectChangeEvent<MetricKey>) => {
    onChange(event.target.value as MetricKey);
  };

  return (
    <FormControl {...formControlProps}>
      <InputLabel id={labelId}>{label}</InputLabel>
      <Select<MetricKey>
        labelId={labelId}
        value={value}
        label={label}
        onChange={handleChange}
        {...selectProps}
      >
        {options.map((option) => (
          <MenuItem key={option.value} value={option.value}>
            {option.label}
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  );
};
