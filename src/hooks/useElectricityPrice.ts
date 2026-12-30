import { useEffect, useMemo, useState } from "react";

import { useCurrency } from "../context/CurrencyContext";
import { electricityPriceEstimate } from "../utils/currency";
import { parseRate } from "../utils/energy";

const priceKey = (currency: string) =>
  currency === "EUR"
    ? "powercalc.electricityPriceEurPerKwh"
    : `powercalc.electricityPrice.${currency}`;

const readStoredPrice = (currency: string) => {
  try {
    const stored = window.localStorage.getItem(priceKey(currency));
    if (stored !== null && parseRate(stored) !== null) return stored;
  } catch {
    // Storage can be disabled. The calculator still works for the current page.
  }
  return undefined;
};

export const useElectricityPrice = () => {
  const { currency, locale } = useCurrency();
  const [draft, setDraft] = useState<{ currency: string; value?: string }>();
  useEffect(() => {
    setDraft({ currency, value: readStoredPrice(currency) });
  }, [currency]);

  // Never apply the previous currency's tariff, even during the first render after switching.
  const ready = draft?.currency === currency;
  const estimate = electricityPriceEstimate(locale, currency);
  const price = ready ? (draft.value ?? estimate.price) : "";
  const custom = ready && draft.value !== undefined;
  const source = custom ? "Your rate" : estimate.source;
  const rate = parseRate(price);
  const formatter = useMemo(
    () => new Intl.NumberFormat(locale, { style: "currency", currency }),
    [locale, currency],
  );
  const cost = (kwh: number) => {
    if (rate === null) return "—";
    const amount = kwh * rate;
    const unit = 10 ** -(formatter.resolvedOptions().maximumFractionDigits ?? 2);
    return amount > 0 && amount < unit ? "< " + formatter.format(unit) : formatter.format(amount);
  };

  const updatePrice = (value?: string) => {
    setDraft({ currency, value });
    if (value !== undefined && parseRate(value) === null) return;
    try {
      if (value === undefined) window.localStorage.removeItem(priceKey(currency));
      else window.localStorage.setItem(priceKey(currency), value);
    } catch {
      // Keep the new rate in memory when storage is blocked or full.
    }
  };

  return { currency, ready, price, source, custom, cost, updatePrice };
};
