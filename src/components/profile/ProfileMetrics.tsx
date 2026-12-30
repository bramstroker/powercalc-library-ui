import PeopleIcon from "@mui/icons-material/People";
import { lazy, Suspense, useState } from "react";
import { Link } from "react-router";

import type { Summary } from "../../api/analytics.api";
import type { PowerProfile } from "../../types/PowerProfile";
import { numberFormat } from "../../utils/formatters";

const ProfileAnalyticsDialog = lazy(() =>
  import("./ProfileAnalyticsDialog").then((module) => ({ default: module.ProfileAnalyticsDialog })),
);

export const ProfileMetrics = ({
  profile,
  summary,
}: {
  profile: PowerProfile;
  summary: Summary;
}) => {
  const [open, setOpen] = useState(false);
  const [visited, setVisited] = useState(false);
  const { installationCount, deviceCount, percentage, available } = profile.usageStats;
  return (
    <section className="pc-community" id="community" aria-labelledby="usage-heading">
      <div className="pc-line">
        <h2 id="usage-heading">
          <PeopleIcon fontSize="small" /> Community usage
        </h2>
        <Link to="/analytics/profiles">All profiles →</Link>
      </div>
      {available === false ? (
        <p>Usage statistics unavailable</p>
      ) : installationCount > 0 ? (
        <>
          <div className="pc-counts">
            <div>
              <strong>{numberFormat.format(installationCount)}</strong>{" "}
              {installationCount === 1 ? "installation" : "installations"}
            </div>
            <div>
              <strong>{numberFormat.format(deviceCount)}</strong>{" "}
              {deviceCount === 1 ? "sensor" : "sensors"}
            </div>
          </div>
          {summary.sampled_installations > 0 && (
            <p>
              {percentage}% of {numberFormat.format(summary.sampled_installations)} opted-in
              installations use this profile.
            </p>
          )}
        </>
      ) : (
        <p>No opted-in usage yet</p>
      )}
      <button
        type="button"
        className="pc-invite"
        aria-haspopup="dialog"
        onClick={() => {
          setVisited(true);
          setOpen(true);
        }}
      >
        How to opt in to analytics →
      </button>
      {visited && (
        <Suspense
          fallback={
            <span role="status" style={{ position: "absolute" }}>
              Loading instructions…
            </span>
          }
        >
          <ProfileAnalyticsDialog open={open} onClose={() => setOpen(false)} />
        </Suspense>
      )}
    </section>
  );
};
