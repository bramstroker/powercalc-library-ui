import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

import { currencies, currencyForLocale } from "../utils/currency";

const CURRENCY_KEY = "powercalc.currency";

type CurrencySettings = {
  currency: string;
  locale: string;
  changeCurrency: (currency: string) => void;
};

const CurrencyContext = createContext<CurrencySettings | null>(null);

export const useCurrency = () => {
  const settings = useContext(CurrencyContext);
  if (!settings) throw new Error("Missing CurrencyProvider");
  return settings;
};

export const CurrencyProvider = ({ children }: { children: ReactNode }) => {
  // Match the static HTML on the first render, then resolve the browser's preference.
  const [currency, setCurrency] = useState("EUR");
  const [locale, setLocale] = useState("en");
  useEffect(() => {
    setLocale(navigator.language);
    let saved = null;
    try {
      saved = window.localStorage.getItem(CURRENCY_KEY);
    } catch {
      // The browser locale also works with storage disabled.
    }
    setCurrency(
      saved && currencies.includes(saved) ? saved : currencyForLocale(navigator.language),
    );
  }, []);

  const changeCurrency = (next: string) => {
    setCurrency(next);
    try {
      window.localStorage.setItem(CURRENCY_KEY, next);
    } catch {
      // Keep using the selected currency for this visit.
    }
  };

  return (
    <CurrencyContext.Provider value={{ currency, locale, changeCurrency }}>
      {children}
    </CurrencyContext.Provider>
  );
};
