import { StatisticsAggregator } from "./StatisticsAggregator";

export const TopDeviceTypes = () => {
  return (
    <StatisticsAggregator
      title="Top device types"
      breadcrumbLabel="Top device types"
      nameColumnLabel="Device type"
      propertyPath="deviceType"
    />
  );
};
