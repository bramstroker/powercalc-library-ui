import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import { Box, Button, Paper, Stack, Typography } from "@mui/material";
import { type ReactNode, useState } from "react";

import { humanizeIdentifier } from "../../../utils/profilePresentation";

import { AuthorContributionsChart } from "./AuthorContributionsChart";
import { AuthorImpact } from "./AuthorImpact";
import type { DeviceTypeCount } from "./useAuthorViewModel";

type Props = {
  dates: readonly Date[];
  deviceTypes: DeviceTypeCount[];
  usageAvailable: boolean;
  reportedSensors: number;
  knownProfileInstallations: number;
  children?: ReactNode;
};

const colors = ["#7185df", "#35b3a5", "#949bad"];

export const AuthorOverview = ({
  dates,
  deviceTypes,
  usageAvailable,
  reportedSensors,
  knownProfileInstallations,
  children,
}: Props) => {
  const [expanded, setExpanded] = useState(false);
  const groups = deviceTypes
    .slice(0, deviceTypes.length > 3 ? 2 : 3)
    .map(({ key, count }) => ({ label: humanizeIdentifier(key), count }));
  if (deviceTypes.length > 3) {
    groups.push({
      label: "Other",
      count: deviceTypes.slice(2).reduce((sum, group) => sum + group.count, 0),
    });
  }
  const showMix = dates.length > 1;
  return (
    <Box id="contributor-activity" sx={{ scrollMarginTop: 88, containerType: "inline-size" }}>
      <Paper
        variant="outlined"
        sx={{
          borderRadius: 2.5,
          display: "grid",
          "& > section": { minWidth: 0, px: 1.75, py: 1.25 },
          "& > section + section": { borderTop: 1, borderColor: "divider" },
          "@container (min-width: 720px)": {
            gridTemplateColumns: showMix ? "1fr 1fr 1.15fr" : "1fr",
            "& > section": { p: 2 },
            "& > section + section": { borderTop: 0, borderLeft: 1, borderColor: "divider" },
          },
        }}
      >
        <AuthorImpact
          singleProfile={dates.length === 1}
          usageAvailable={usageAvailable}
          reportedSensors={reportedSensors}
          knownProfileInstallations={knownProfileInstallations}
        />
        {showMix && (
          <Box component="section" aria-labelledby="mix-heading">
            <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center" }}>
              <Typography component="h2" id="mix-heading" sx={{ fontWeight: 700 }}>
                Device mix
              </Typography>
              {children && (
                <Button
                  size="small"
                  aria-expanded={expanded}
                  aria-label="Details by device type and manufacturer"
                  aria-controls="author-details"
                  onClick={() => setExpanded(!expanded)}
                  endIcon={
                    <ExpandMoreIcon sx={{ transform: expanded ? "rotate(180deg)" : "none" }} />
                  }
                  sx={{ textTransform: "none", my: -0.75, minHeight: 36 }}
                >
                  Details
                </Button>
              )}
            </Stack>
            <Stack
              direction="row"
              aria-hidden="true"
              sx={{
                gap: "2px",
                borderRadius: 1,
                overflow: "hidden",
                height: 8,
                my: 0.875,
                "@container (min-width: 720px)": { my: 1.5 },
              }}
            >
              {groups.map(({ label, count }, i) => (
                <Box key={label} sx={{ flex: count, bgcolor: colors[i] }} />
              ))}
            </Stack>
            <Stack
              direction="row"
              sx={{
                flexWrap: "wrap",
                columnGap: 1.5,
                rowGap: 0.5,
                "@container (min-width: 720px)": { flexDirection: "column" },
              }}
            >
              {groups.map(({ label, count }, i) => (
                <Stack
                  key={label}
                  direction="row"
                  sx={{ gap: 0.625, alignItems: "center", fontSize: 13 }}
                >
                  <Box sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: colors[i] }} />
                  <Box component="span" sx={{ flex: 1 }}>
                    {label}
                  </Box>
                  <strong>{count}</strong>
                </Stack>
              ))}
            </Stack>
          </Box>
        )}
        {dates.length > 1 && <AuthorContributionsChart dates={dates} />}
      </Paper>
      {showMix && children && (
        <Box id="author-details" hidden={!expanded} sx={{ mt: 2 }}>
          {expanded && children}
        </Box>
      )}
    </Box>
  );
};
