import Typography from "@mui/material/Typography";

import type { PowerProfile } from "../../../types/PowerProfile";
import { hasSwitchStates, isPlug } from "../../../utils/energy";
import { colorModeLabel, humanizeIdentifier } from "../../../utils/profilePresentation";

import { watts } from "./AttributeRenderers";
import type { ProfileAttribute } from "./types";

export const createPowerAttributes = (profile: PowerProfile): ProfileAttribute[] => [
  {
    label: "Max power",
    value: profile.maxPower,
    group: "power",
    render: watts,
  },
  {
    label: "Power range",
    value: profile.powerRange?.min,
    group: "power",
    render: () =>
      profile.powerRange ? watts(`${profile.powerRange.min} – ${profile.powerRange.max}`) : null,
  },
  {
    label: "Rated power",
    value: profile.deviceSpecs?.ratedPower,
    group: "power",
    render: (value) => (
      <>
        {watts(value)}{" "}
        <Typography variant="body2" color="text.secondary" component="span">
          claimed
        </Typography>
      </>
    ),
  },
  {
    label: "Maximum load",
    value: isPlug(profile) ? null : profile.deviceSpecs?.maxLoadWatts,
    group: "power",
    render: watts,
  },
  {
    label: "Light output",
    value: profile.deviceSpecs?.lumens,
    group: "power",
    render: (value) => (
      <>
        {String(value)} lm
        {profile.maxPower ? (
          <Typography variant="body2" color="text.secondary" component="span">
            {" "}
            · {Math.round(Number(value) / profile.maxPower)} lm/W
          </Typography>
        ) : null}
      </>
    ),
  },
  {
    label: "Standby power",
    value: profile.standbyPower,
    group: "power",
    render: watts,
  },
  {
    label: "Standby power on",
    value: hasSwitchStates(profile) ? null : profile.standbyPowerOn,
    group: "power",
    render: watts,
  },
  {
    label: "Calculation strategy",
    value: profile.calculationStrategy,
    group: "power",
    filterKey: "calculationStrategy",
    display: humanizeIdentifier,
  },
  {
    label: "Connected load",
    value: profile.onlySelfUsage ? "Excluded" : null,
    group: "power",
  },
  {
    label: "Color modes",
    value: profile.colorModes,
    group: "power",
    filterKey: "colorMode",
    stackValues: true,
    display: colorModeLabel,
  },
];
