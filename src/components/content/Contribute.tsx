import BoltOutlinedIcon from "@mui/icons-material/BoltOutlined";
import ForumOutlinedIcon from "@mui/icons-material/ForumOutlined";
import LaunchIcon from "@mui/icons-material/Launch";
import SearchIcon from "@mui/icons-material/Search";
import { Alert, Box, Button, Link, Stack, Typography } from "@mui/material";
import Grid from "@mui/material/Grid";
import type { ReactNode } from "react";
import { Link as RouterLink } from "react-router";

import { useHydratedSearchParams } from "../../hooks/useHydratedSearchParams";
import { DATASET_TERMS_PATH } from "../../seo/dataset";
import { DirectoryHeader } from "../shared/directory/DirectoryHeader";
import { InformationCard } from "../shared/InformationCard";
import { PageBreadcrumbs } from "../shared/PageBreadcrumbs";
import { ResourceLink } from "../shared/ResourceLink";

import { ReportedModelCard } from "./ReportedModelCard";

const MEASURE_GUIDE_URL = "https://docs.powercalc.nl/contributing/measure/";
const CONTRIBUTING_GUIDE_URL = "https://docs.powercalc.nl/contributing/";
const LIGHT_REQUEST_URL =
  "https://github.com/bramstroker/homeassistant-powercalc/discussions/categories/request-light-models";

type StepProps = {
  number: number;
  title: string;
  children: ReactNode;
};

const ContributionStep = ({ number, title, children }: StepProps) => (
  <Box
    component="li"
    sx={{
      display: "grid",
      gridTemplateColumns: "30px minmax(0, 1fr)",
      columnGap: 1.25,
      listStyle: "none",
    }}
  >
    <Box
      aria-hidden="true"
      sx={{
        width: 30,
        height: 30,
        display: "grid",
        placeItems: "center",
        borderRadius: "50%",
        color: "primary.main",
        fontWeight: 700,
        bgcolor: "action.hover",
      }}
    >
      {number}
    </Box>
    <Box>
      <Typography
        component="h3"
        variant="subtitle1"
        sx={{ fontWeight: 700, color: "text.primary" }}
      >
        {title}
      </Typography>
      <Typography color="text.secondary" sx={{ mt: 0.5 }}>
        {children}
      </Typography>
    </Box>
  </Box>
);

const SelectedDevice = () => {
  const [params] = useHydratedSearchParams();
  const manufacturer = params.get("manufacturer")?.trim();
  const model = params.get("model")?.trim();
  return manufacturer && model && manufacturer.length <= 64 && model.length <= 64 ? (
    <ReportedModelCard manufacturer={manufacturer} model={model} />
  ) : null;
};

export const Contribute = () => (
  <>
    <PageBreadcrumbs items={[{ label: "Home", to: "/" }, { label: "Contribute" }]} />

    <DirectoryHeader
      title="Contribute a device profile"
      summary={
        <>
          Share measurements from your own device. If you cannot measure a light,{" "}
          <Link href="#request-heading">see how to request a profile</Link>.
        </>
      }
      actions={
        <Button
          variant="contained"
          href={MEASURE_GUIDE_URL}
          target="_blank"
          rel="noopener noreferrer"
          endIcon={<LaunchIcon />}
        >
          Start measuring
        </Button>
      }
    />
    <SelectedDevice />
    <Grid container spacing={2} sx={{ alignItems: "flex-start" }}>
      <Grid size={{ xs: 12, md: 8 }}>
        <InformationCard
          id="contribution-steps-heading"
          title="How to contribute"
          icon={<BoltOutlinedIcon />}
          actions={
            <ResourceLink href={CONTRIBUTING_GUIDE_URL}>
              View all contribution guidance
            </ResourceLink>
          }
        >
          <Typography color="text.secondary" sx={{ mb: 2 }}>
            The Powercalc measure tool controls the device, reads a compatible power meter and
            prepares the files needed for a contribution.
          </Typography>

          <Stack component="ol" spacing={2} sx={{ p: 0, m: 0 }}>
            <ContributionStep number={1} title="Check for an existing profile">
              <Link component={RouterLink} to="/">
                Search the library
              </Link>{" "}
              by model ID or barcode. Your device may be listed as an alias under another brand.
              Check the exact model ID because similar names can refer to different hardware.
            </ContributionStep>
            <ContributionStep number={2} title="Measure the device">
              Use an accurate meter and let readings settle. On Home Assistant OS, use the guided
              app. The command-line tool supports additional setups and meters.
            </ContributionStep>
            <ContributionStep number={3} title="Review and submit">
              Check the files and measurements, then open a pull request. Only submit data you can
              share under{" "}
              <Link component={RouterLink} to={DATASET_TERMS_PATH}>
                CC BY 4.0
              </Link>
              . Others can use your data in paid products. When sharing it, they must give credit,
              link to the license and indicate any changes.
            </ContributionStep>
          </Stack>

          <Alert severity="warning" sx={{ mt: 2 }}>
            Measuring mains-powered equipment can be dangerous. Follow the safety guidance and do
            not use equipment you are not qualified to operate.
          </Alert>
        </InformationCard>
      </Grid>

      <Grid size={{ xs: 12, md: 4 }}>
        <Stack spacing={2}>
          <InformationCard
            id="missing-heading"
            title="Which devices need help?"
            icon={<SearchIcon />}
            actions={
              <ResourceLink to="/analytics/profiles?view=missing">
                Browse missing models
              </ResourceLink>
            }
          >
            <Typography>
              See which models are reported by the most installations. An existing profile may only
              need another model ID.
            </Typography>
          </InformationCard>
          <InformationCard
            id="request-heading"
            title="Need a light profile?"
            icon={<ForumOutlinedIcon />}
            actions={<ResourceLink href={LIGHT_REQUEST_URL}>Request a light profile</ResourceLink>}
          >
            <Typography>
              Only light profiles have a request board. Include the manufacturer, product name and
              model ID so someone with the exact same model can measure it.
            </Typography>
          </InformationCard>
        </Stack>
      </Grid>
    </Grid>
  </>
);
