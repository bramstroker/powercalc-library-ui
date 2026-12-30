import electricityPrices from "../config/electricityPrices.json";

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

// Indicative household rates per kWh. See the README for sources and reference periods.
const regionalPrices: Record<string, number> = electricityPrices.byRegion;
const currencyPrices: Record<string, number> = electricityPrices.byCurrency;

export const electricityPriceEstimate = (locale: string, currency: string) => {
  const region = new Intl.Locale(locale).region;
  // A manually selected currency can differ from the browser region's currency.
  const local = region && byRegion[region] === currency ? regionalPrices[region] : undefined;
  const price = (local ?? currencyPrices[currency])?.toFixed(2) ?? "";
  const source =
    local != null ? region + " estimate" : price ? currency + " estimate" : "No estimate";
  return { price, source };
};

export const defaultElectricityPrice = (locale: string, currency: string) =>
  electricityPriceEstimate(locale, currency).price;
