import { integrationLabel } from "../../../utils/integrationLabel";
import { humanizeIdentifier } from "../../../utils/profilePresentation";

const CATEGORY_LABELS: Record<string, string> = {
  gui: "User interface",
  yaml: "YAML",
  library_builtin: "Built-in library",
  library_custom: "Custom library",
};

export const sensorCategoryLabel = (key: string, dimension: string) => {
  // Keep custom integration domains as reported, even if they match a sensor label.
  if (dimension === "by_source_integration") {
    return integrationLabel(key);
  }
  return Object.prototype.hasOwnProperty.call(CATEGORY_LABELS, key)
    ? CATEGORY_LABELS[key]
    : humanizeIdentifier(key);
};
