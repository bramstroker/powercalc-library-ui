import DevicesOtherIcon from "@mui/icons-material/DevicesOther";
import HomeIcon from "@mui/icons-material/Home";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import { Box, IconButton, Stack, Typography } from "@mui/material";
import { useState } from "react";

import { numberFormat } from "../../../utils/formatters";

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
}: Props) => {
  const [explained, setExplained] = useState(false);
  return (
    <Box component="section" aria-labelledby="impact-heading">
      <Stack direction="row" sx={{ alignItems: "center", gap: 0.5 }}>
        <Typography id="impact-heading" component="h2" sx={{ fontWeight: 700 }}>
          {singleProfile ? "Profile usage" : "Community impact"}
        </Typography>
        {usageAvailable && !singleProfile && (
          <IconButton
            size="small"
            sx={{ my: -0.75 }}
            aria-label="How usage is counted"
            aria-expanded={explained}
            onClick={() => setExplained(!explained)}
          >
            <InfoOutlinedIcon sx={{ fontSize: 17 }} />
          </IconButton>
        )}
      </Stack>
      {usageAvailable ? (
        <>
          <Box
            sx={{
              display: "flex",
              gap: 1,
              mt: 0.5,
              flexWrap: "wrap",
              "@container (min-width: 720px)": {
                mt: 1.5,
                flexDirection: singleProfile ? "row" : "column",
              },
            }}
          >
            {[
              {
                value: reportedSensors,
                label: reportedSensors === 1 ? "reported sensor" : "reported sensors",
                Icon: DevicesOtherIcon,
              },
              {
                value: knownProfileInstallations,
                label:
                  knownProfileInstallations === 1
                    ? "profile installation"
                    : "profile installations",
                Icon: HomeIcon,
              },
            ].map(({ value, label, Icon }) => (
              <Box
                key={label}
                sx={{
                  flex: "1 1 7rem",
                  "@container (min-width: 720px)": {
                    flex: singleProfile ? "0 1 14rem" : "none",
                    display: "flex",
                    alignItems: "center",
                    flexWrap: "wrap",
                    columnGap: 1.25,
                  },
                }}
              >
                <Stack direction="row" sx={{ alignItems: "center", gap: 0.75 }}>
                  <Icon color="primary" fontSize="small" />
                  <Typography
                    sx={{ fontWeight: 800, fontSize: { xs: 20, md: 26 }, lineHeight: 1.2 }}
                  >
                    {numberFormat.format(value)}
                  </Typography>
                </Stack>
                <Typography color="text.secondary" sx={{ fontSize: 13 }}>
                  {label}
                </Typography>
              </Box>
            ))}
          </Box>
          {explained && (
            <Typography variant="body2" sx={{ mt: 1 }}>
              Each Home Assistant installation counts once for each contributed profile it uses.
            </Typography>
          )}
        </>
      ) : (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          Usage statistics unavailable
        </Typography>
      )}
    </Box>
  );
};
