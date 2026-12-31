import { Box, Button, Stack } from "@mui/material";
import { useSuspenseQuery } from "@tanstack/react-query";
import { lazy, Suspense, useState } from "react";
import { Link } from "react-router";

import { useHydratedSearchParams } from "../../hooks/useHydratedSearchParams";
import { useViewport } from "../../hooks/useIsDesktop";
import { analyticsProfilesQuery } from "../../queries/analytics.query";

import { AnalyticsHeader } from "./AnalyticsHeader";
import { MissingProfiles } from "./MissingProfiles";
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
  const [params] = useHydratedSearchParams();
  const missing = params.get("view") === "missing";
  const [showTable, setShowTable] = useState(false);

  return (
    <>
      <AnalyticsHeader
        title={missing ? "Missing profiles" : "Profile usage"}
        description={
          missing
            ? "These models have no match in the current library. At least five installations must report a model before it appears here. Some models may only need an alias."
            : "Compare the share of installations using each profile. One installation can use several profiles."
        }
        showSampleSize={!missing}
        breadcrumbItems={[
          { label: "Home", to: "/" },
          { label: "Analytics", to: "/analytics" },
          { label: "Profiles" },
        ]}
        filterSection={
          <Stack direction="row" sx={{ gap: 1, flexWrap: "wrap" }}>
            <Button
              size="small"
              variant="outlined"
              component={Link}
              to={missing ? "/analytics/profiles" : "?view=missing"}
              sx={{ textTransform: "none" }}
            >
              {missing ? "Profile usage" : "Missing profiles"}
            </Button>
            {!missing && viewport === "mobile" && (
              <Button
                size="small"
                variant="outlined"
                sx={{ textTransform: "none" }}
                onClick={() => setShowTable((current) => !current)}
              >
                {showTable ? "Show compact list" : "Show sortable table"}
              </Button>
            )}
          </Stack>
        }
      />
      <Box sx={{ minHeight: "100dvh" }}>
        {missing ? (
          <MissingProfiles names={names} />
        ) : viewport === null ? (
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
