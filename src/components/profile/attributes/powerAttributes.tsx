import type { PowerProfile } from "../../../types/PowerProfile";
import { hasSwitchStates } from "../../../utils/energy";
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
    label: "Light efficacy",
    value:
      profile.deviceSpecs?.lumens && profile.maxPower
        ? Math.round(profile.deviceSpecs.lumens / profile.maxPower) + " lm/W"
        : null,
    group: "power",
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
    label: "Connected load in profile",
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
