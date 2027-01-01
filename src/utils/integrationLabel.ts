const INTEGRATION_LABELS: Record<string, string> = {
  esphome: "ESPHome",
  hue: "Philips Hue",
  mqtt: "MQTT",
  shelly: "Shelly",
  zha: "ZHA",
  zwave_js: "Z-Wave JS",
  unknown: "Unknown",
};

// Preserve the domain for custom integrations without a known display name.
export const integrationLabel = (key: string) =>
  Object.hasOwn(INTEGRATION_LABELS, key) ? INTEGRATION_LABELS[key] : key;
