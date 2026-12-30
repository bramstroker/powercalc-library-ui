import { useSyncExternalStore } from "react";
import { useSearchParams } from "react-router";

const subscribe = () => () => {};
const empty = new URLSearchParams();

export const useHydrated = () =>
  useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

// All query variants share the same static HTML. Match that snapshot during hydration only,
// then read the real URL, including on the first render after a client-side navigation.
export const useHydratedSearchParams = () => {
  const [params, setParams] = useSearchParams();
  const searchParams = useHydrated() ? params : empty;
  return [searchParams, setParams] as const;
};
