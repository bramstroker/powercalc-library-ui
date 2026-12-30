import { useState } from "react";
import { useLocation } from "react-router";

import { useHydratedSearchParams } from "./useHydratedSearchParams";
import type { SearchParamChanges } from "./useUrlSearchParams";

// A router navigation can commit after the next keystroke or slider event. Keep the
// controls on the latest selection until the URL catches up, then follow it again.
export const useScenarioParams = () => {
  const { state } = useLocation();
  const [urlParams, setUrlParams] = useHydratedSearchParams();
  const [pending, setPending] = useState<URLSearchParams>();
  if (pending && pending.toString() === urlParams.toString()) setPending(undefined);
  const searchParams = pending ?? urlParams;

  const updateSearchParams = (changes: SearchParamChanges) => {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(changes)) {
      if (value === null) next.delete(key);
      else next.set(key, value);
    }
    setPending(next);
    setUrlParams(next, { replace: true, preventScrollReset: true, state });
  };

  const change = (key: string, value: string, defaultValue = "") =>
    updateSearchParams({ [key]: value === defaultValue ? null : value });

  return { searchParams, change, updateSearchParams };
};
