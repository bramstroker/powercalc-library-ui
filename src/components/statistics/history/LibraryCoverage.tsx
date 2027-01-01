import ShowChartIcon from "@mui/icons-material/ShowChart";
import { Box, Button, Link, Stack, TextField, Typography } from "@mui/material";
import { useState } from "react";
import { Link as RouterLink, useLocation } from "react-router";

import { useLibrary } from "../../../context/LibraryContext";
import { useUrlSearchParams } from "../../../hooks/useUrlSearchParams";
import type { PowerProfile } from "../../../types/PowerProfile";
import { facetValueLabel } from "../../../utils/facetValueLabel";
import { plural } from "../../../utils/plural";
import { manufacturerPath } from "../../../utils/urlSlugs.mjs";
import { ManufacturerLogo } from "../../manufacturer/logo/ManufacturerLogo";
import { ReportHeader } from "../../shared/directory/ReportHeader";
import { RankingTable } from "../../shared/RankingTable";
import { ResourceLink } from "../../shared/ResourceLink";

import { isoDay, metricSlug, monthRange } from "./history";
import { HistoryChart } from "./HistoryChart";
import { PeriodSelect, ResultsSelect } from "./HistoryControls";

const dimensions = [
  { id: "brand", label: "Manufacturer", field: "manufacturer" },
  { id: "device", label: "Device type", field: "deviceType" },
  { id: "strategy", label: "Calculation strategy", field: "calculationStrategy" },
] as const;

const categories = (profiles: PowerProfile[], dimension: (typeof dimensions)[number]) => {
  const counts = new Map<string, number>();
  for (const p of profiles) {
    const name = dimension.field === "manufacturer" ? p.manufacturer.dirName : p[dimension.field];
    if (name) counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return [...counts]
    .map(([name, count]) => ({
      name,
      count,
      key: "library_" + dimension.id + "_" + metricSlug(name),
    }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "en"));
};

export const LibraryCoverage = ({ today }: { today: Date }) => {
  const { powerProfiles, manufacturers } = useLibrary();
  const { pathname } = useLocation();
  const { searchParams, updateSearchParams } = useUrlSearchParams();
  const [limit, setLimit] = useState(10);
  const key = searchParams.get("category");
  const dimension =
    dimensions.find((d) => key?.startsWith("library_" + d.id + "_")) ??
    dimensions.find((d) => d.id === searchParams.get("by")) ??
    (pathname.replace(/\/$/, "").endsWith("top-device-types") ? dimensions[1] : dimensions[0]);
  const rows = categories(powerProfiles, dimension);
  const selected = rows.find((r) => r.key === key) ?? rows[0];
  const { period, years, value } = monthRange(today, searchParams.get("period"));
  const label = (name: string) =>
    dimension.field === "manufacturer"
      ? (manufacturers[name]?.fullName ?? name)
      : facetValueLabel(dimension.field, name);
  const to = (name: string) =>
    dimension.field === "manufacturer"
      ? manufacturerPath(name)
      : "/?" + dimension.field + "=" + encodeURIComponent(name);
  const select = (category: string) => updateSearchParams({ category });
  const total = powerProfiles.length;
  const categoryLabel =
    dimension.id === "strategy"
      ? rows.length === 1
        ? "1 calculation strategy"
        : rows.length + " calculation strategies"
      : plural(rows.length, dimension.label.toLowerCase());
  return (
    <>
      <ReportHeader
        section="statistics"
        title="Library coverage"
        summary="Compare the profiles available today and follow one category over time."
      />
      <Stack direction="row" sx={{ alignItems: "center", flexWrap: "wrap", gap: 1.5, mb: 2 }}>
        <TextField
          select
          size="small"
          label="Group by"
          slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
          value={dimension.id}
          onChange={(e) => updateSearchParams({ by: e.target.value, category: null })}
        >
          {dimensions.map((d) => (
            <option key={d.id} value={d.id}>
              {d.label}
            </option>
          ))}
        </TextField>
        <TextField
          select
          size="small"
          label="Category"
          slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
          value={selected?.key ?? ""}
          onChange={(e) => select(e.target.value)}
          sx={{ minWidth: 190, maxWidth: "100%" }}
        >
          {rows.map((r) => (
            <option key={r.key} value={r.key}>
              {label(r.name)}
            </option>
          ))}
        </TextField>
        <PeriodSelect
          years={years}
          value={value}
          onChange={(period) => updateSearchParams({ period })}
        />
      </Stack>
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "minmax(0,1fr)", md: "minmax(0,1fr) minmax(0,1fr)" },
          alignItems: "start",
          gap: 2,
        }}
      >
        {selected && (
          <Box
            id="coverage-trend"
            sx={{ scrollMarginTop: 88, position: { md: "sticky" }, top: 85 }}
          >
            <HistoryChart
              today={today}
              period={period}
              title={label(selected.name) + " profiles"}
              metrics={[[selected.key, "Profiles"]]}
              note="Last observation per complete UTC month. Early library counts are estimates. Categories begin when their metadata becomes available."
            />
            <ResourceLink to={to(selected.name)}>
              Browse {label(selected.name)} profiles
            </ResourceLink>
          </Box>
        )}
        <Box>
          <Stack
            direction="row"
            sx={{
              alignItems: "center",
              justifyContent: "space-between",
              gap: 1.5,
              mb: 1.5,
              flexWrap: "wrap",
            }}
          >
            <Box>
              <Typography variant="h6" component="h2">
                Current catalog · {isoDay(today)}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {categoryLabel} · {plural(total, "profile")} in the library
              </Typography>
            </Box>
            <ResultsSelect limit={limit} setLimit={setLimit} />
          </Stack>
          <RankingTable
            title={"Profiles by " + dimension.label.toLowerCase()}
            nameLabel={dimension.label}
            countLabel="Profiles"
            shareLabel="Share of library"
            rows={rows.slice(0, limit || undefined).map((r) => ({
              id: r.key,
              count: r.count,
              share: ((r.count * 100) / total).toFixed(1) + "%",
              name: (
                <Stack direction="row" sx={{ alignItems: "center", gap: 0.75 }}>
                  {dimension.id === "brand" && (
                    <Box sx={{ display: { xs: "none", sm: "flex" } }}>
                      <ManufacturerLogo manufacturer={manufacturers[r.name]} size={24} />
                    </Box>
                  )}
                  <Link component={RouterLink} to={to(r.name)} sx={{ minWidth: 0 }}>
                    {label(r.name)}
                  </Link>
                  <Button
                    aria-label={"Show trend for " + label(r.name)}
                    aria-pressed={selected?.key === r.key}
                    variant={selected?.key === r.key ? "contained" : "outlined"}
                    size="small"
                    sx={{ minWidth: 34, ml: "auto", px: 0.5 }}
                    onClick={() => {
                      select(r.key);
                      if (window.matchMedia("(max-width: 899px)").matches)
                        document
                          .getElementById("coverage-trend")
                          ?.scrollIntoView({ block: "start" });
                    }}
                  >
                    <ShowChartIcon fontSize="small" />
                  </Button>
                </Stack>
              ),
            }))}
          />
        </Box>
      </Box>
      <Stack direction="row" sx={{ gap: 2, mt: 2, flexWrap: "wrap" }}>
        <ResourceLink to="/statistics/top-measure-devices">Most-used power meters</ResourceLink>
        <ResourceLink to="/measurement-quality">Measurement quality</ResourceLink>
        <ResourceLink to={"/statistics/growth?period=" + value}>Project growth</ResourceLink>
      </Stack>
    </>
  );
};
