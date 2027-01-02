import type { PowerProfile } from "../types/PowerProfile";
import { hasSwitchStates, isPlug } from "../utils/energy";

const units = { W: "WTT", V: "VLT" } as const;

// Use the actual API field as the identifier, including for zero readings.
const quantity = (propertyID: string, name: string, unitText: keyof typeof units = "W") => ({
  "@type": "PropertyValue",
  propertyID,
  name,
  unitText,
  unitCode: units[unitText],
});

export const profileMeasurements = (profile: PowerProfile) => {
  const values = [];
  const reused = profile.linkedProfile || /\bcopied from\b/i.test(profile.measureDescription ?? "");
  const method = reused
    ? "Reused measurement"
    : profile.measureMethod === "script"
      ? "Scripted measurement"
      : profile.measureMethod === "manual"
        ? "Manual measurement"
        : profile.measureMethod || undefined;

  if (profile.typicalPower != null) {
    values.push({
      ...quantity("typical_power", "Typical power (estimated 24-hour average)"),
      value: profile.typicalPower,
      description: profile.typicalPowerDescription,
      measurementTechnique: "Estimate",
    });
  }
  if (profile.standbyPower != null) {
    const source = profile.measurementSources?.find(
      (s) => !s.fields || s.fields.includes("standby_power"),
    );
    const technique = source
      ? source.type === "manufacturer_lab"
        ? "Manufacturer lab measurement"
        : "Manufacturer specification"
      : method;
    values.push({
      ...quantity("standby_power", "Standby power"),
      value: profile.standbyPower,
      measurementTechnique: profile.standbyPowerEstimated ? "Estimate" : technique,
    });
  }
  if (hasSwitchStates(profile)) {
    values.push({
      ...quantity("standby_power_on", "Own power with switch on"),
      value: profile.standbyPowerOn,
      measurementTechnique: method,
    });
  } else if (profile.maxPower != null && !isPlug(profile)) {
    values.push({
      ...quantity("max_power", "Maximum power"),
      value: profile.maxPower,
      measurementTechnique: method,
    });
  }
  if (profile.deviceSpecs?.ratedPower != null) {
    values.push({
      ...quantity("device_specs.rated_power", "Rated power"),
      value: profile.deviceSpecs.ratedPower,
      measurementTechnique: "Manufacturer specification",
    });
  }
  if (profile.mainsVoltage != null) {
    values.push({
      ...quantity("mains_voltage", "Nominal mains voltage", "V"),
      value: profile.mainsVoltage,
    });
  }
  if (profile.voltageRange) {
    values.push({
      ...quantity("voltage_range", "Recorded voltage range", "V"),
      minValue: profile.voltageRange.min,
      maxValue: profile.voltageRange.max,
    });
  }
  return values.length ? values : undefined;
};
