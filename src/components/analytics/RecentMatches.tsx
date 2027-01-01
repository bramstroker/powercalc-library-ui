import { Box, Link, Typography } from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { Link as RouterLink } from "react-router";

import type { MissingProfile } from "../../api/analytics.api";
import { browseLibraryQuery } from "../../queries/library.query";
import { findReportedModel, type ReportedModel } from "../../utils/reportedModels";

const storageKey = "powercalc:public-missing-models";
const month = 30 * 24 * 60 * 60 * 1000;
type Report = ReportedModel & { seen: number };
const identifier = ({ manufacturer, model }: ReportedModel) =>
  JSON.stringify([manufacturer, model]);

// The missing-profiles endpoint only returns today's public report. Never infer
// support from disappearance alone: the reporting count may simply have dropped.
const readReports = (): Report[] => {
  try {
    const reports: Report[] = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
    const now = Date.now();
    return reports.filter(
      (row) =>
        typeof row?.manufacturer === "string" &&
        typeof row.model === "string" &&
        typeof row.seen === "number" &&
        row.seen > now - month &&
        row.seen <= now,
    );
  } catch {
    return [];
  }
};

export const RecentMatches = ({ rows }: { rows: MissingProfile[] }) => {
  const [previous] = useState(readReports);
  const disappeared = useMemo(() => {
    const current = new Set(rows.map(identifier));
    return previous.filter((report) => !current.has(identifier(report)));
  }, [rows, previous]);

  useEffect(() => {
    const seen = Date.now();
    const current = rows
      .filter((row) => row.installation_count >= 5)
      .map(({ manufacturer, model }) => ({ manufacturer, model, seen }));
    try {
      if (current.length || disappeared.length) {
        localStorage.setItem(
          storageKey,
          JSON.stringify([...current, ...disappeared].slice(0, 1000)),
        );
      } else {
        localStorage.removeItem(storageKey);
      }
    } catch {
      // The public report also works when storage is disabled.
    }
  }, [rows, disappeared]);

  const { data: library } = useQuery({
    ...browseLibraryQuery(),
    enabled: !!disappeared.length,
    retry: false,
  });
  const matches = useMemo(
    () =>
      library
        ? disappeared.flatMap((report) => {
            const exact = findReportedModel(library, report).filter((candidate) => candidate.exact);
            return exact.length === 1 ? [{ report, profile: exact[0] }] : [];
          })
        : [],
    [library, disappeared],
  );

  if (!matches.length) return null;
  return (
    <Box
      component="section"
      aria-labelledby="recent-matches"
      sx={{ mb: 2, overflowWrap: "anywhere" }}
    >
      <Typography id="recent-matches" component="h2" variant="h6" sx={{ fontWeight: 700 }}>
        Recently matched models
      </Typography>
      <Typography variant="body2" color="text.secondary">
        These models appeared in public reports viewed in this browser in the past 30 days. Each now
        matches one profile by ID or alias.
      </Typography>
      <ul>
        {matches.slice(0, 10).map(({ report, profile }) => (
          <li key={identifier(report)}>
            {report.manufacturer} {report.model} →{" "}
            <Link component={RouterLink} to={profile.path + "?tab=history"}>
              {profile.label} history
            </Link>
          </li>
        ))}
      </ul>
    </Box>
  );
};
