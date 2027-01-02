import { CalculationStrategy } from "../../types/CalculationStrategy";
import type { PowerProfile } from "../../types/PowerProfile";
import { formatDateUtc } from "../../utils/dateFormat";
import { annualKwh, hasSwitchStates } from "../../utils/energy";
import { dailySchedule, formatEnergy } from "../../utils/energyScenario";
import {
  colorModeLabel,
  connectivityLabel,
  humanizeIdentifier,
  scopeLabel,
} from "../../utils/profilePresentation";

const watts = (value?: number | null) => (value == null ? null : value + " W");
const list = (values?: string[]) => values?.slice().sort().join(", ") || null;
const date = (value?: Date | null) =>
  value && Number.isFinite(value.getTime())
    ? formatDateUtc(value, { month: "short", day: "numeric", year: "numeric" })
    : null;

// Use only catalogue values available across devices. A typical daily average already
// includes idle time, and a switch's own consumption excludes the connected load.
export const comparisonEnergy = (profile: PowerProfile, hours: number) => {
  const { typicalPower, standbyPower, powerRange, maxPower } = profile;
  if (typicalPower != null)
    return { basis: "24 h average", kwh: annualKwh(typicalPower), scheduled: false };
  const relay = hasSwitchStates(profile);
  if (
    !relay &&
    profile.calculationStrategy === CalculationStrategy.FIXED &&
    powerRange &&
    powerRange.min === powerRange.max &&
    standbyPower == null
  ) {
    return { basis: "Constant draw", kwh: annualKwh(powerRange.min), scheduled: false };
  }
  const active = relay ? profile.standbyPowerOn : (maxPower ?? powerRange?.max);
  if (active == null && standbyPower == null) return { basis: null, kwh: null, scheduled: false };
  const schedule = dailySchedule(standbyPower ?? undefined, active, hours);
  return {
    basis: active == null ? "Standby only" : relay ? "Switch on / off" : "Peak / standby",
    kwh: schedule?.total ?? null,
    scheduled: true,
  };
};

export const comparisonRows = (
  profiles: PowerProfile[],
  hours: number,
  cost: (usage: number) => string,
) => {
  const devices = profiles.map((profile) => ({
    ...profile,
    energy: comparisonEnergy(profile, hours),
  }));
  type Device = (typeof devices)[number];
  const row = (
    label: string,
    read: (device: Device) => string | null | undefined,
    annual = false,
  ) => {
    const values = devices.map((profile) => read(profile) || "—");
    return { label, values, different: new Set(values).size > 1, annual };
  };
  const sections = [
    {
      label: "Energy & power",
      rows: [
        row(
          "Annual energy",
          (p) => (p.energy.kwh == null ? null : formatEnergy(p.energy.kwh)),
          true,
        ),
        row("Annual cost", (p) => (p.energy.kwh == null ? null : cost(p.energy.kwh)), true),
        row("Calculation basis", (p) => p.energy.basis),
        row("Standby", (p) =>
          p.standbyPower == null
            ? null
            : watts(p.standbyPower) + (p.standbyPowerEstimated ? " (estimated)" : ""),
        ),
        row("Switch on", (p) => (hasSwitchStates(p) ? watts(p.standbyPowerOn) : null)),
        row("Peak power", (p) => watts(p.maxPower ?? p.powerRange?.max)),
        row("Typical power", (p) => watts(p.typicalPower)),
        row("Standby per year", (p) =>
          p.standbyPower == null ? null : formatEnergy(annualKwh(p.standbyPower)),
        ),
      ],
    },
    {
      label: "Device specifications",
      rows: [
        row("Device type", (p) => humanizeIdentifier(p.deviceType)),
        row("Connectivity", (p) => list(p.deviceSpecs?.connectivity?.map(connectivityLabel))),
        row("Socket", (p) => list(p.deviceSpecs?.socket)),
        row(
          "Form factor",
          (p) => p.deviceSpecs?.formFactor && humanizeIdentifier(p.deviceSpecs.formFactor),
        ),
        row("Light output", (p) =>
          p.deviceSpecs?.lumens == null ? null : p.deviceSpecs.lumens + " lm",
        ),
        row("Rated power", (p) => watts(p.deviceSpecs?.ratedPower)),
        row("Rated efficiency", (p) => {
          const { lumens, ratedPower } = p.deviceSpecs ?? {};
          return lumens != null && ratedPower && ratedPower > 0
            ? (lumens / ratedPower).toFixed(1) + " lm/W"
            : null;
        }),
        row("Color modes", (p) => list(p.colorModes.map(colorModeLabel))),
        row("Power monitoring", (p) =>
          p.deviceSpecs?.powerMonitoring == null
            ? null
            : p.deviceSpecs.powerMonitoring
              ? "Built in"
              : "No",
        ),
        row("Power reading (W)", (p) =>
          p.deviceSpecs?.meteringScope?.power
            ? scopeLabel(p.deviceSpecs.meteringScope.power)
            : null,
        ),
        row("Energy counter (kWh)", (p) =>
          p.deviceSpecs?.meteringScope?.energy
            ? scopeLabel(p.deviceSpecs.meteringScope.energy)
            : null,
        ),
        row("Maximum load", (p) => watts(p.deviceSpecs?.maxLoadWatts)),
      ],
    },
    {
      label: "Profile & measurements",
      rows: [
        row("Strategy", (p) => humanizeIdentifier(p.calculationStrategy)),
        row("Variants", (p) => String(p.subProfileCount)),
        row("Measurement method", (p) => p.measureMethod && humanizeIdentifier(p.measureMethod)),
        row("Power meter", (p) => p.measureDevice),
        row("Mains voltage", (p) => (p.mainsVoltage == null ? null : p.mainsVoltage + " V")),
        row("LUT smoothness", (p) => (p.lutQuality ? p.lutQuality.score + " / 100" : null)),
        row("Measurements updated", (p) => date(p.measurementUpdatedAt)),
        row("Manufacturer credits", (p) =>
          list(p.measurementSources?.map((s) => s.credit ?? s.name)),
        ),
        row("Measurements from", (p) => p.linkedProfile),
        row("Discovery", (p) => humanizeIdentifier(p.discoveryBy ?? "entity")),
        row("Listed integrations", (p) => list(p.compatibleIntegrations)),
        row("Minimum Powercalc version", (p) => p.minVersion),
      ],
    },
  ];
  return {
    scheduled: devices.some((p) => p.energy.scheduled),
    standbyOnly: devices.some((p) => p.energy.basis === "Standby only"),
    sections: sections.map((section) => ({
      ...section,
      rows: section.rows.filter((r) => r.annual || r.values.some((v) => v !== "—")),
    })),
  };
};
