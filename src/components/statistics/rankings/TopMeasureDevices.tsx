import { StatisticsAggregator } from "./StatisticsAggregator";

export const TopMeasureDevices = () => {
  return (
    <StatisticsAggregator
      title="Most-used power meters"
      note="Profiles without a recorded meter still count towards the library total."
      breadcrumbLabel="Power meters"
      nameColumnLabel="Power meter"
      propertyPath="measureDevice"
    />
  );
};
