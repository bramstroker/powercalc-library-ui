export const numberFormat = new Intl.NumberFormat("en-US");

export const compactNumberFormat = new Intl.NumberFormat("en", { notation: "compact" });

export const percentFormat = new Intl.NumberFormat("en-US", {
  style: "percent",
  maximumFractionDigits: 2,
});

const regionNames = new Intl.DisplayNames(["en"], { type: "region" });

/** Turns a country code into readable text, while preserving unknown analytics values. */
export const formatCountryName = (code: string): string => {
  // Node and browser CLDR versions disagree on the long region name.
  if (code.toUpperCase() === "HK") return "Hong Kong";
  try {
    return regionNames.of(code.toUpperCase()) ?? code;
  } catch {
    return code;
  }
};
