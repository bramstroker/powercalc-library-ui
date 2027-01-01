import { Box, Link, Typography } from "@mui/material";
import type { ReactNode } from "react";
import { Link as RouterLink, useLocation } from "react-router";

import { useHydratedSearchParams } from "../../hooks/useHydratedSearchParams";
import { useSummary } from "../../hooks/useSummary";
import type { BreadcrumbItem } from "../../seo/breadcrumbs";
import { plural } from "../../utils/plural";
import { ReportHeader } from "../shared/directory/ReportHeader";

import { reportGroups } from "./reportGroups";

const ReportNavigation = () => {
  const { pathname } = useLocation();
  const [params] = useHydratedSearchParams();
  const path = pathname.replace(/\/$/, "");
  const current =
    path === reportGroups.profiles.path && params.get("view") === "missing"
      ? path + "?view=missing"
      : path;
  const group = Object.values(reportGroups).find((g) => g.pages.some(({ to }) => to === current));
  if (!group) return null;
  return (
    <Box
      component="nav"
      aria-label={group.title}
      sx={{ display: "flex", borderBottom: 1, borderColor: "divider", mb: 2 }}
    >
      {group.pages.map(({ label, to }) => (
        <Link
          key={to}
          component={RouterLink}
          to={to}
          underline="none"
          aria-current={to === current ? "page" : undefined}
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            px: { xs: 1, sm: 2 },
            py: 1,
            fontSize: "0.875rem",
            minHeight: 44,
            textAlign: "center",
            fontWeight: 600,
            borderBottom: 3,
            borderColor: to === current ? "primary.main" : "transparent",
            color: to === current ? "primary.main" : "text.secondary",
            "&:hover": { bgcolor: "action.hover" },
          }}
        >
          {label}
        </Link>
      ))}
    </Box>
  );
};

interface AnalyticsHeaderProps {
  title: string;
  description: string;
  overview?: boolean;
  breadcrumb?: string;
  parent?: BreadcrumbItem;
  filterSection?: ReactNode;
  showSampleSize?: boolean;
}

export const AnalyticsHeader = ({
  title,
  description,
  overview,
  breadcrumb,
  parent,
  filterSection,
  showSampleSize = true,
}: AnalyticsHeaderProps) => {
  const { data } = useSummary();
  return (
    <>
      <ReportHeader
        section="analytics"
        overview={overview}
        parent={parent}
        breadcrumb={breadcrumb}
        title={title}
        actions={filterSection}
        summary={
          <>
            {description}
            <Typography component="span" variant="caption" sx={{ display: "block", mt: 0.5 }}>
              {showSampleSize
                ? `Current sample · ${plural(data.sampled_installations, "installation")}`
                : "Reports use Powercalc analytics from installations"}{" "}
              reporting on at least two days.{" "}
              <Link
                href="https://docs.powercalc.nl/misc/analytics/"
                target="_blank"
                rel="noopener noreferrer"
              >
                Learn how to opt in
              </Link>
            </Typography>
          </>
        }
      />
      <ReportNavigation />
    </>
  );
};
