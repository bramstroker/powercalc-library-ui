import { Typography } from "@mui/material";
import { useQuery } from "@tanstack/react-query";

import { flagsQuery } from "../../../queries/analytics.query";
import { numberFormat } from "../../../utils/formatters";
import { ReportError } from "../../shared/ReportError";

import { InstallationDistribution } from "./InstallationDistribution";

const features = [
  ["global_gui_config", "Global settings in the UI"],
  ["yaml_config", "At least one YAML sensor"],
  ["custom_profiles", "Custom profiles installed"],
  ["group_include", "Group includes"],
  ["measure_app", "Measure app"],
];

export const FeatureUsage = () => {
  const { data, isError, refetch } = useQuery(flagsQuery());
  const rows = features.flatMap(([key, label]) => {
    const row = data?.find((item) => item.flag === key);
    if (!row || !row.total_installations) return [];
    return [
      {
        id: key,
        label,
        count: row.true_installations,
        percentage: (100 * row.true_installations) / row.total_installations,
        detail: `No ${numberFormat.format(row.false_installations)} · Unknown ${numberFormat.format(row.unknown_installations)}`,
      },
    ];
  });
  return (
    <InstallationDistribution
      title="Feature usage"
      description="Bars show the share of installations using each feature. Unknown means the installation did not report this information."
      rows={rows}
      empty={
        data ? (
          <Typography>No feature data available.</Typography>
        ) : isError ? (
          <ReportError report="feature usage" retry={() => void refetch()} />
        ) : (
          <Typography role="status">Loading feature usage…</Typography>
        )
      }
    />
  );
};
