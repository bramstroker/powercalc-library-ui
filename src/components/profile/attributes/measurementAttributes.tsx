import { Stack } from "@mui/material";
import Link from "@mui/material/Link";
import Typography from "@mui/material/Typography";
import { Link as RouterLink } from "react-router";

import type { PowerProfile } from "../../../types/PowerProfile";
import { formatTimestampUtc } from "../../../utils/dateFormat";
import { mainsVoltageBand } from "../../../utils/libraryFiltering";
import { humanizeIdentifier } from "../../../utils/profilePresentation";
import { QualityBadge } from "../../library/presentation/QualityBadge";

import { MeasureDescription, Timestamp, volts } from "./AttributeRenderers";
import { FilterLink } from "./ProfileAttributeGrid";
import type { ProfileAttribute } from "./types";

export const createMeasurementAttributes = (profile: PowerProfile): ProfileAttribute[] => [
  {
    label: "Power meter",
    value: profile.measureDevice,
    group: "measurement",
    filterKey: "measureDevice",
  },
  {
    label: "Method",
    value: profile.measureMethod,
    group: "measurement",
    filterKey: "measureMethod",
    display: humanizeIdentifier,
  },

  {
    label: "Voltage range",
    value: profile.voltageRange?.min,
    group: "measurement",
    render: () =>
      profile.voltageRange
        ? volts(
            profile.voltageRange.min === profile.voltageRange.max
              ? String(profile.voltageRange.min)
              : `${profile.voltageRange.min} – ${profile.voltageRange.max}`,
          )
        : null,
  },
  {
    label: "Mains voltage",
    value: profile.mainsVoltage,
    group: "measurement",
    render: () =>
      profile.mainsVoltage ? (
        <FilterLink
          filterKey="mainsVoltage"
          value={mainsVoltageBand(profile.mainsVoltage)}
          label="Mains voltage"
        >
          {volts(profile.mainsVoltage)}
        </FilterLink>
      ) : null,
  },
  {
    label: "Measurements updated",
    value: profile.measurementUpdatedAt && formatTimestampUtc(profile.measurementUpdatedAt),
    group: "measurement",
    render: () =>
      profile.measurementUpdatedAt ? <Timestamp date={profile.measurementUpdatedAt} /> : null,
  },
  {
    label: "Meter firmware",
    value: profile.measureDeviceFirmware,
    group: "measurement",
  },
  {
    label: "Measurement notes",
    wide: true,
    value: profile.measureDescription,
    group: "measurement",
    render: (value) => <MeasureDescription description={String(value)} />,
  },
  {
    label: "LUT curve quality",
    wide: true,
    value: profile.lutQuality?.score,
    group: "measurement",
    render: (value) => (
      <Stack spacing={1} sx={{ alignItems: "flex-start" }}>
        <QualityBadge score={value as number} showBand />
        {profile.lutQuality?.brightness != null &&
          profile.lutQuality.colorTemp != null &&
          profile.lutQuality.brightness !== profile.lutQuality.colorTemp && (
            <Typography variant="body2" color="text.secondary" component="span">
              brightness {profile.lutQuality.brightness} · color temp {profile.lutQuality.colorTemp}
            </Typography>
          )}
        <Typography variant="body2" color="text.secondary">
          Curve smoothness on a 0–100 scale. This is not an accuracy percentage.
        </Typography>
        <Link
          component={RouterLink}
          to="/measurement-quality#quality-bands-heading"
          variant="body2"
        >
          How this score works
        </Link>
      </Stack>
    ),
  },
];
