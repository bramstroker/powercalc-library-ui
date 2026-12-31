import { Box, Button, Stack, TextField, Typography } from "@mui/material";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { lazy, Suspense, useMemo, useState } from "react";
import { Link } from "react-router";

import { useHydratedSearchParams } from "../../hooks/useHydratedSearchParams";
import { useViewport } from "../../hooks/useIsDesktop";
import { useUrlSearchParams } from "../../hooks/useUrlSearchParams";
import { analyticsProfilesQuery } from "../../queries/analytics.query";
import { browseLibraryQuery } from "../../queries/library.query";

import { AnalyticsHeader } from "./AnalyticsHeader";
import { MissingProfiles } from "./MissingProfiles";
import { ProfileRanking } from "./ProfileRanking";
import type { ProfilePoint } from "./ProfileScatter";
import { ProfileStatsList } from "./ProfileStatsList";

const ProfileScatter = lazy(() =>
  import("./ProfileScatter").then((module) => ({ default: module.ProfileScatter })),
);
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
  const { searchParams, updateSearchParams } = useUrlSearchParams();
  const [search, setSearch] = useState("");
  const { data: library } = useQuery(browseLibraryQuery());
  const points = useMemo(() => {
    const types = new Map<string, string>();
    for (const brand of library?.manufacturers ?? []) {
      for (const model of brand.models ?? []) {
        for (const id of [model.id, ...(model.legacy_ids ?? [])])
          types.set(`${brand.dir_name}/${id}`, model.device_type);
      }
    }
    return data.map((row) => ({
      ...row,
      brand: Object.hasOwn(names, row.manufacturer) ? names[row.manufacturer] : row.manufacturer,
      deviceType: types.get(`${row.manufacturer}/${row.model}`) || "unknown",
    }));
  }, [library, names, data]);
  const device = searchParams.get("type") ?? "";
  const selected = points.find(
    (row) =>
      row.model === searchParams.get("model") &&
      row.manufacturer === searchParams.get("manufacturer"),
  );
  const selectProfile = (row?: ProfilePoint) => {
    setSearch("");
    updateSearchParams({
      manufacturer: row?.manufacturer ?? null,
      model: row?.model ?? null,
      page: null,
    });
  };
  const subset = selected
    ? [selected]
    : device
      ? points.filter((row) => row.deviceType === device)
      : points;
  const term = search.trim().toLowerCase();
  const filtered = term
    ? subset.filter(({ manufacturer, model }) =>
        [manufacturer, Object.hasOwn(names, manufacturer) ? names[manufacturer] : "", model].some(
          (value) => value.toLowerCase().includes(term),
        ),
      )
    : subset;
  if (!data.length) return <Typography>No profile usage data available.</Typography>;
  return (
    <>
      <ProfileRanking rows={data} names={names} />
      <Suspense
        fallback={
          <Box sx={{ minHeight: 400 }} role="status">
            Loading profile chart…
          </Box>
        }
      >
        <ProfileScatter
          rows={points}
          selected={selected}
          device={device}
          onSelect={selectProfile}
          onDevice={(type) => {
            setSearch("");
            updateSearchParams({ type: type || null, manufacturer: null, model: null, page: null });
          }}
        />
      </Suspense>
      <Box sx={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 1.5, mb: 2 }}>
        <Typography component="h2" variant="h6" sx={{ mr: "auto" }}>
          {selected || device ? "Filtered profiles" : "All profiles"} (
          {filtered.length.toLocaleString()})
        </Typography>
        <TextField
          type="search"
          label="Search manufacturer or model"
          size="small"
          sx={{ width: { xs: "100%", sm: 320 } }}
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            if (selected || searchParams.has("page"))
              updateSearchParams({ page: null, manufacturer: null, model: null });
          }}
        />
      </Box>
      {!filtered.length ? (
        <Typography role="status">No profiles match your search.</Typography>
      ) : table ? (
        <Suspense fallback={loading}>
          <ProfileStatsGrid rows={filtered} manufacturers={names} />
        </Suspense>
      ) : (
        <ProfileStatsList rows={filtered} manufacturers={names} />
      )}
    </>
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
