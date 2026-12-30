import { Box, Button } from "@mui/material";
import { useSuspenseQuery } from "@tanstack/react-query";
import { lazy, Suspense, useState } from "react";

import { useViewport } from "../../hooks/useIsDesktop";
import { analyticsProfilesQuery } from "../../queries/analytics.query";

import { AnalyticsHeader } from "./AnalyticsHeader";
import { ProfileStatsList } from "./ProfileStatsList";

const ProfileStatsGrid = lazy(() =>
  import("./ProfileStatsGrid").then((module) => ({ default: module.ProfileStatsGrid })),
);

const loading = (
  <Box role="status" sx={{ minHeight: "100dvh" }}>
    Loading profile usage…
  </Box>
);

type Props = { names: Record<string, string> };

const ProfileResults = ({ names, table }: Props & { table: boolean }) => {
  const { data } = useSuspenseQuery(analyticsProfilesQuery());
  return table ? (
    <ProfileStatsGrid rows={data} manufacturers={names} />
  ) : (
    <ProfileStatsList rows={data} manufacturers={names} />
  );
};

export const Profiles = ({ names }: Props) => {
  const viewport = useViewport();
  const [showTable, setShowTable] = useState(false);

  return (
    <>
      <AnalyticsHeader
        title="Profile usage"
        description="Compare the share of installations using each profile. One installation can use several profiles."
        breadcrumbItems={[
          { label: "Home", to: "/" },
          { label: "Analytics", to: "/analytics" },
          { label: "Profiles" },
        ]}
        filterSection={
          viewport === "mobile" && (
            <Button
              size="small"
              variant="outlined"
              sx={{ textTransform: "none" }}
              onClick={() => setShowTable((current) => !current)}
            >
              {showTable ? "Show compact list" : "Show sortable table"}
            </Button>
          )
        }
      />
      <Box sx={{ minHeight: "100dvh" }}>
        {viewport === null ? (
          loading
        ) : (
          <Suspense fallback={loading}>
            <ProfileResults names={names} table={viewport === "desktop" || showTable} />
          </Suspense>
        )}
      </Box>
    </>
  );
};
