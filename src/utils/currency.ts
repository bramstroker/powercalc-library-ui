import regionCurrencies from "./regionCurrencies.json";

// Region defaults from Foundation Locale (ICU, December 2026), excluding the no-currency code XXX.
// To refresh, read Locale(identifier: "und_" + region.identifier).currency for Locale.Region.isoRegions.
const byRegion: Record<string, string> = regionCurrencies;
export const currencies = [...new Set(Object.values(byRegion))].sort();

export const currencyForLocale = (locale: string) => {
  // A language alone doesn't identify the country where someone pays their bill.
  const region = new Intl.Locale(locale).region;
  return (region && byRegion[region]) || "EUR";
};
