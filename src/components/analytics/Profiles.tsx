import { Box, Button } from "@mui/material";
import { useSuspenseQuery } from "@tanstack/react-query";
import { lazy, Suspense, useState } from "react";

import { useLibrary } from "../../context/LibraryContext";
import { useViewport } from "../../hooks/useIsDesktop";
import { analyticsProfilesQuery } from "../../queries/analytics.query";

import { AnalyticsHeader } from "./AnalyticsHeader";
import { ProfileStatsList } from "./ProfileStatsList";

const ProfileStatsGrid = lazy(() =>
  import("./ProfileStatsGrid").then((module) => ({ default: module.ProfileStatsGrid })),
);

const loading = (
  <Box role="status" sx={{ minHeight: 320 }}>
    Loading profile usage…
  </Box>
);

export const Profiles = () => {
  const viewport = useViewport();
  const [showTable, setShowTable] = useState(false);
  const { data } = useSuspenseQuery(analyticsProfilesQuery());
  const { manufacturers } = useLibrary();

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
      <Suspense fallback={loading}>
        {viewport === null ? (
          loading
        ) : viewport === "desktop" || showTable ? (
          <ProfileStatsGrid rows={data} manufacturers={manufacturers} />
        ) : (
          <ProfileStatsList rows={data} manufacturers={manufacturers} />
        )}
      </Suspense>
    </>
  );
};
