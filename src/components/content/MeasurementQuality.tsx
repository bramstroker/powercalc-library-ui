import AutoGraphIcon from "@mui/icons-material/AutoGraph";
import BoltOutlinedIcon from "@mui/icons-material/BoltOutlined";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutlineOutlined";
import ElectricalServicesIcon from "@mui/icons-material/ElectricalServices";
import ElectricMeterIcon from "@mui/icons-material/ElectricMeter";
import ScienceOutlinedIcon from "@mui/icons-material/ScienceOutlined";
import { Alert, Chip, List, ListItem, ListItemIcon, Stack, Typography } from "@mui/material";
import Grid from "@mui/material/Grid";

import { QUALITY_BAND_COLORS, QUALITY_BANDS } from "../../utils/lutQuality";
import { DirectoryHeader } from "../shared/directory/DirectoryHeader";
import { InformationCard } from "../shared/InformationCard";
import { PageBreadcrumbs } from "../shared/PageBreadcrumbs";
import { ResourceLink } from "../shared/ResourceLink";

const MEASURE_GUIDE_URL = "https://docs.powercalc.nl/contributing/measure/";
const METER_SETUP_URL = "https://docs.powercalc.nl/contributing/measure/setup/";
const LOW_POWER_GUIDE_URL =
  "https://docs.powercalc.nl/contributing/measure/low-power-measurements/";

const qualityRange = (index: number) => {
  const band = QUALITY_BANDS[index];
  const previous = QUALITY_BANDS[index - 1];
  return previous ? band.min + "–<" + previous.min : band.min + "–100";
};

const CHECKS = [
  "The manufacturer and exact model ID match your device",
  "The power meter, measurement method and firmware are recorded",
  "The measured or nominal voltage fits your region",
  "The calculation strategy and available power range suit your use case",
  "Any value marked estimated is acceptable for your needs",
] as const;

export const MeasurementQuality = () => (
  <>
    <PageBreadcrumbs items={[{ label: "Home", to: "/" }, { label: "Measurement quality" }]} />

    <DirectoryHeader
      title="Measurement quality"
      summary="Check whether a profile matches your device and how its power values were obtained."
    />
    <Alert severity="info" sx={{ mb: 2 }}>
      A profile estimates a device&apos;s power use from its state. It is not a replacement for a
      calibrated meter when billing-grade or safety-critical accuracy is required.
    </Alert>

    <Grid container spacing={2}>
      <Grid size={{ xs: 12, md: 6 }}>
        <InformationCard
          id="assessment-heading"
          title="Before using a profile"
          icon={<CheckCircleOutlineIcon />}
          actions={
            <>
              <ResourceLink to="/">Browse profiles</ResourceLink>
              <ResourceLink to="/contribute">Improve the library</ResourceLink>
            </>
          }
        >
          <List dense disablePadding aria-label="Profile quality checklist">
            {CHECKS.map((check) => (
              <ListItem key={check} disableGutters sx={{ alignItems: "flex-start" }}>
                <ListItemIcon sx={{ minWidth: 32, mt: 0.25 }}>
                  <CheckCircleOutlineIcon color="primary" fontSize="small" />
                </ListItemIcon>
                <Typography>{check}</Typography>
              </ListItem>
            ))}
          </List>
        </InformationCard>
      </Grid>

      <Grid size={{ xs: 12, md: 6 }}>
        <InformationCard
          id="methodology-heading"
          title="Methodology"
          icon={<ScienceOutlinedIcon />}
          actions={<ResourceLink href={MEASURE_GUIDE_URL}>Read the measurement guide</ResourceLink>}
        >
          <Typography>
            Contributors use the Powercalc measure tool to control a physical device, wait for each
            state to settle and sample a compatible power meter. The resulting readings are stored
            as a fixed value, a linear model or a lookup table (LUT), depending on how the device
            behaves.
          </Typography>
          <Typography sx={{ mt: 1.5 }}>
            Profiles can record the meter, method, firmware, settings and measurement notes. These
            details help you check how contributors collected the readings. Missing details make the
            results harder to verify.
          </Typography>
        </InformationCard>
      </Grid>

      <Grid size={{ xs: 12, md: 6 }}>
        <InformationCard
          id="quality-bands-heading"
          title="LUT quality bands"
          icon={<AutoGraphIcon />}
        >
          <Typography>
            LUT profiles receive a 0–100 smoothness score. The profile score is the lowest score
            across its LUT files, including subprofiles. The bands below show how to read that
            score.
          </Typography>
          <Stack direction="row" useFlexGap sx={{ flexWrap: "wrap", gap: 1, mt: 2 }}>
            {QUALITY_BANDS.map((band, index) => (
              <Chip
                key={band.label}
                variant="outlined"
                color={QUALITY_BAND_COLORS[band.label]}
                label={band.label + ": " + qualityRange(index)}
              />
            ))}
          </Stack>
          <Typography sx={{ mt: 2 }}>
            The score describes how smooth and consistent the measured curve is. It does{" "}
            <strong>not</strong> validate meter accuracy. Fixed, linear and playbook profiles have
            no LUT curve and therefore no score.
          </Typography>
        </InformationCard>
      </Grid>

      <Grid size={{ xs: 12, md: 6 }}>
        <InformationCard
          id="meters-heading"
          title="Supported meters"
          icon={<ElectricMeterIcon />}
          actions={
            <>
              <ResourceLink href={METER_SETUP_URL}>Check meter setup options</ResourceLink>
              <ResourceLink to="/statistics/top-measure-devices">
                Most-used power meters
              </ResourceLink>
            </>
          }
        >
          <Typography>
            The measure tool can read a Home Assistant power sensor that reports watts. Direct and
            alternative inputs currently include Shelly, Tasmota, Tuya, TP-Link Kasa, myStrom,
            manual entry and OCR. Availability differs between the guided Home Assistant app and the
            CLI.
          </Typography>
          <Alert severity="warning" variant="outlined" sx={{ mt: 2 }}>
            Software support is not an accuracy certification. Resolution, update frequency and
            low-load accuracy still depend on the particular meter and setup.
          </Alert>
        </InformationCard>
      </Grid>

      <Grid size={{ xs: 12, md: 6 }}>
        <InformationCard
          id="voltage-heading"
          title="Voltage caveats"
          icon={<ElectricalServicesIcon />}
          actions={
            <ResourceLink href={LOW_POWER_GUIDE_URL}>Read the low-power guidance</ResourceLink>
          }
        >
          <Typography>
            The same device can draw different power at different mains voltages. When available, a
            profile shows the observed voltage range and a nominal mains voltage. Compare these
            values with your local supply, especially when reusing a profile measured in another
            region.
          </Typography>
          <Typography sx={{ mt: 1.5 }}>
            The library filters group profiles into 120 V and 230 V bands. Comparisons filter by the
            nominal voltage listed in each profile. If the voltage is missing, check the device
            specifications before choosing a profile.
          </Typography>
        </InformationCard>
      </Grid>

      <Grid size={{ xs: 12, md: 6 }}>
        <InformationCard
          id="estimated-heading"
          title="Estimated values"
          icon={<BoltOutlinedIcon />}
        >
          <Typography>
            Powercalc ultimately estimates consumption from device state, but most profile models
            are based on real measurements. When a profile explicitly marks standby power as an
            assumption, the profile page labels it <strong>estimated, not measured</strong>.
          </Typography>
          <Typography sx={{ mt: 1.5 }}>
            Very small loads are difficult for consumer meters to resolve. A documented estimate can
            be more honest than a rounded zero, but a direct measurement with suitable hardware is
            preferred. No estimate label should be read as a precision guarantee for every other
            value.
          </Typography>
        </InformationCard>
      </Grid>
    </Grid>
  </>
);
