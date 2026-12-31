import { humanizeIdentifier } from "../../../utils/profilePresentation";

const CATEGORY_LABELS: Record<string, string> = {
  gui: "User interface",
  yaml: "YAML",
  library_builtin: "Built-in library",
  library_custom: "Custom library",
};

const INTEGRATION_LABELS: Record<string, string> = {
  esphome: "ESPHome",
  hue: "Philips Hue",
  mqtt: "MQTT",
  shelly: "Shelly",
  zha: "ZHA",
  zwave_js: "Z-Wave JS",
  unknown: "Unknown",
};

export const sensorCategoryLabel = (key: string, dimension: string) => {
  // Keep custom integration domains as reported, even if they match a sensor label.
  if (dimension === "by_source_integration") {
    return Object.hasOwn(INTEGRATION_LABELS, key) ? INTEGRATION_LABELS[key] : key;
  }
  return Object.prototype.hasOwnProperty.call(CATEGORY_LABELS, key)
    ? CATEGORY_LABELS[key]
    : humanizeIdentifier(key);
};
