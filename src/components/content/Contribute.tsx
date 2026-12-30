import BoltOutlinedIcon from "@mui/icons-material/BoltOutlined";
import ForumOutlinedIcon from "@mui/icons-material/ForumOutlined";
import LaunchIcon from "@mui/icons-material/Launch";
import SearchOutlinedIcon from "@mui/icons-material/SearchOutlined";
import UploadFileOutlinedIcon from "@mui/icons-material/UploadFileOutlined";
import { Alert, Box, Button, Link, Paper, Stack, Typography } from "@mui/material";
import Grid from "@mui/material/Grid";
import type { ReactNode } from "react";
import { Link as RouterLink } from "react-router";

import { PageBreadcrumbs } from "../shared/PageBreadcrumbs";

const MEASURE_GUIDE_URL = "https://docs.powercalc.nl/contributing/measure/";
const CONTRIBUTING_GUIDE_URL = "https://docs.powercalc.nl/contributing/";
const LIGHT_REQUEST_URL =
  "https://github.com/bramstroker/homeassistant-powercalc/discussions/categories/request-light-models";

type StepProps = {
  icon: ReactNode;
  number: number;
  title: string;
  children: ReactNode;
};

const ContributionStep = ({ icon, number, title, children }: StepProps) => (
  <Box
    component="li"
    sx={{
      display: "grid",
      gridTemplateColumns: "40px minmax(0, 1fr)",
      columnGap: 2,
      listStyle: "none",
    }}
  >
    <Box
      aria-hidden="true"
      sx={{
        width: 40,
        height: 40,
        display: "grid",
        placeItems: "center",
        borderRadius: "50%",
        color: "primary.main",
        bgcolor: "action.hover",
      }}
    >
      {icon}
    </Box>
    <Box>
      <Typography component="h3" variant="h6" sx={{ fontWeight: 700 }}>
        {number}. {title}
      </Typography>
      <Typography color="text.secondary" sx={{ mt: 0.5 }}>
        {children}
      </Typography>
    </Box>
  </Box>
);

export const Contribute = () => (
  <>
    <PageBreadcrumbs items={[{ label: "Home", to: "/" }, { label: "Contribute" }]} />

    <Box sx={{ maxWidth: 840, mb: { xs: 4, sm: 5 } }}>
      <Typography component="h1" variant="h4" sx={{ fontWeight: 800 }}>
        Contribute a device profile
      </Typography>
      <Typography color="text.secondary" sx={{ mt: 1.5, lineHeight: 1.7, maxWidth: 760 }}>
        Missing a device? Share measurements from your own model. If you cannot measure a light,{" "}
        <Link href="#request-heading">see how to request a profile</Link>.
      </Typography>
      <Button
        sx={{ mt: 3 }}
        variant="contained"
        size="large"
        href={MEASURE_GUIDE_URL}
        target="_blank"
        rel="noopener noreferrer"
        endIcon={<LaunchIcon />}
      >
        Start measuring
      </Button>
    </Box>

    <Grid container spacing={3} sx={{ alignItems: "flex-start" }}>
      <Grid size={{ xs: 12, md: 8 }}>
        <Paper
          component="section"
          aria-labelledby="contribution-steps-heading"
          variant="outlined"
          sx={{ p: { xs: 2.5, sm: 4 } }}
        >
          <Typography
            id="contribution-steps-heading"
            component="h2"
            variant="h5"
            sx={{ fontWeight: 750 }}
          >
            How to contribute
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 1, mb: 3 }}>
            The Powercalc measure tool controls the device, reads a compatible power meter and
            prepares the files needed for a contribution.
          </Typography>

          <Stack component="ol" spacing={3} sx={{ p: 0, m: 0 }}>
            <ContributionStep
              number={1}
              title="Check for an existing profile"
              icon={<SearchOutlinedIcon />}
            >
              <Link component={RouterLink} to="/">
                Search the library
              </Link>{" "}
              by model ID or barcode. Your device may be listed as an alias under another brand.
              Check the exact model ID because similar names can refer to different hardware.
            </ContributionStep>
            <ContributionStep number={2} title="Measure the device" icon={<BoltOutlinedIcon />}>
              Use an accurate meter and let readings settle. On Home Assistant OS, use the guided
              app. The command-line tool supports additional setups and meters.
            </ContributionStep>
            <ContributionStep
              number={3}
              title="Review and submit"
              icon={<UploadFileOutlinedIcon />}
            >
              Check the generated files and measurements, then open a pull request for review.
            </ContributionStep>
          </Stack>

          <Alert severity="warning" sx={{ mt: 3 }}>
            Measuring mains-powered equipment can be dangerous. Follow the safety guidance and do
            not use equipment you are not qualified to operate.
          </Alert>

          <Button
            href={CONTRIBUTING_GUIDE_URL}
            target="_blank"
            rel="noopener noreferrer"
            endIcon={<LaunchIcon />}
            sx={{ mt: 2 }}
          >
            View all contribution guidance
          </Button>
        </Paper>
      </Grid>

      <Grid size={{ xs: 12, md: 4 }}>
        <Paper
          component="section"
          aria-labelledby="request-heading"
          variant="outlined"
          sx={{ p: { xs: 2.5, sm: 3 } }}
        >
          <ForumOutlinedIcon color="primary" sx={{ fontSize: 32, mb: 1 }} />
          <Typography id="request-heading" component="h2" variant="h6" sx={{ fontWeight: 700 }}>
            Need a light profile?
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 1.5 }}>
            Only light profiles have a request board. Include the manufacturer, product name and
            model ID so someone with the exact same model can measure it.
          </Typography>
          <Button
            variant="outlined"
            href={LIGHT_REQUEST_URL}
            target="_blank"
            rel="noopener noreferrer"
            endIcon={<LaunchIcon />}
            sx={{ mt: 2 }}
          >
            Request a light profile
          </Button>
        </Paper>
      </Grid>
    </Grid>
  </>
);
