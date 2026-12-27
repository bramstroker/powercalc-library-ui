import { useSyncExternalStore } from "react";

/** Mirrors the theme's `md` breakpoint, which the library layout switches on. */
export const DESKTOP_MEDIA_QUERY = "(min-width: 900px)";

const subscribe = (onChange: () => void) => {
  const query = window.matchMedia(DESKTOP_MEDIA_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

/** Wait for hydration before choosing a result layout or fetching its code. */
export const useViewport = () =>
  useSyncExternalStore<"desktop" | "mobile" | null>(
    subscribe,
    () => (window.matchMedia(DESKTOP_MEDIA_QUERY).matches ? "desktop" : "mobile"),
    () => null,
  );

export const useIsDesktop = () => useViewport() === "desktop";
