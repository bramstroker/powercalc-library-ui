import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import DevicesOtherIcon from "@mui/icons-material/DevicesOther";
import HomeIcon from "@mui/icons-material/Home";
import { Box, Link } from "@mui/material";

import { MetricCard } from "../../shared/MetricCard";
import { SectionHeader } from "../../shared/SectionHeader";

type Props = {
  singleProfile: boolean;
  usageAvailable: boolean;
  reportedSensors: number;
  knownProfileInstallations: number;
};

export const AuthorImpact = ({
  singleProfile,
  usageAvailable,
  reportedSensors,
  knownProfileInstallations,
}: Props) => (
  <Box
    component="section"
    id="contributor-activity"
    aria-labelledby="impact-heading"
    sx={{ scrollMarginTop: 88, mt: 2 }}
  >
    <SectionHeader
      id="impact-heading"
      title={singleProfile ? "Profile usage" : "Activity & impact"}
      description={
        !usageAvailable
          ? "Usage statistics unavailable"
          : !singleProfile &&
            "Usage across all contributed profiles. A Home Assistant installation counts once for each profile it uses."
      }
      actions={
        !singleProfile && (
          <Link
            href="#contributed-profiles"
            variant="body2"
            sx={{ display: "inline-flex", alignItems: "center", gap: 0.5 }}
          >
            Back to profiles <ArrowUpwardIcon sx={{ fontSize: 16 }} />
          </Link>
        )
      }
    />
    {usageAvailable && (
      <Box sx={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 2 }}>
        <MetricCard
          value={reportedSensors}
          label={reportedSensors === 1 ? "reported sensor" : "reported sensors"}
          icon={<DevicesOtherIcon />}
        />
        <MetricCard
          value={knownProfileInstallations}
          label={knownProfileInstallations === 1 ? "profile installation" : "profile installations"}
          icon={<HomeIcon />}
        />
      </Box>
    )}
  </Box>
);
