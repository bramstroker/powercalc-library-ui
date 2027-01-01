const measurementLabels = new Map([
  ["standby_power", "Standby power"],
  ["standby_power_on", "Standby power on"],
  ["mains_voltage", "Mains voltage"],
  ["measure_device", "Power meter"],
  ["measure_device_firmware", "Meter firmware"],
  ["measure_method", "Measurement method"],
  ["measure_description", "Measurement notes"],
  ["measure_settings", "Measurement settings"],
  ["calculation_strategy", "Calculation strategy"],
  ["fixed_config", "Fixed power settings"],
  ["linear_config", "Linear power settings"],
  ["measurements.color_temp", "Color temperature readings"],
  ["measurements.hs", "Hue and saturation readings"],
  ["measurements.brightness", "Brightness readings"],
]);

export const measurementLabel = (field: string) =>
  measurementLabels.get(field) ??
  (field.startsWith("measurements.") || field === "lut.csv" ? "Measurement data" : undefined);

export const measurementChanges = (fields: string[]) =>
  [...new Set(fields.map(measurementLabel))].filter(Boolean).join(" · ");
