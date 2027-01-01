import { useCallback, useRef } from "react";
import { useLocation } from "react-router";

import { useHydratedSearchParams } from "./useHydratedSearchParams";

export type SearchParamChanges = Readonly<Record<string, string | null>>;

/**
 * Reads URL search parameters and applies partial updates without adding browser-history entries.
 * A local draft makes multiple updates issued before React Router commits build on each other.
 */
export const useUrlSearchParams = () => {
  const { state } = useLocation();
  const [searchParams, setSearchParams] = useHydratedSearchParams();
  const currentQuery = searchParams.toString();
  const draftRef = useRef(new URLSearchParams(searchParams));
  const observedQueryRef = useRef(currentQuery);

  if (observedQueryRef.current !== currentQuery) {
    draftRef.current = new URLSearchParams(searchParams);
    observedQueryRef.current = currentQuery;
  }

  const updateSearchParams = useCallback(
    (update: SearchParamChanges | ((draft: URLSearchParams) => SearchParamChanges)) => {
      const next = new URLSearchParams(draftRef.current);
      const changes = typeof update === "function" ? update(next) : update;
      for (const [key, value] of Object.entries(changes)) {
        if (value === null) {
          next.delete(key);
        } else {
          next.set(key, value);
        }
      }

      draftRef.current = next;
      setSearchParams(next, { replace: true, preventScrollReset: true, state });
    },
    [setSearchParams, state],
  );

  return { searchParams, updateSearchParams };
};
