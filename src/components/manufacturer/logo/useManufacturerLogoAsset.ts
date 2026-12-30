import { useEffect, useState, useRef } from "react";

import {
  getCachedManufacturerLogoAsset,
  loadManufacturerLogoAsset,
  type ManufacturerLogoAsset,
  type ManufacturerLogoSource,
} from "./manufacturerLogoAssets";

type ResolvedLogoAsset = {
  cacheKey: string;
  asset: ManufacturerLogoAsset;
};

// All the empty logo slots on a directory page share a single observer.
const pending = new Map<Element, () => void>();
let observer: IntersectionObserver | undefined;

const observeLogo = (element: Element, load: () => void) => {
  observer ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer?.unobserve(entry.target);
        pending.get(entry.target)?.();
        pending.delete(entry.target);
      }
    },
    { rootMargin: "240px" },
  );
  pending.set(element, load);
  observer.observe(element);
  return () => {
    observer?.unobserve(element);
    pending.delete(element);
  };
};

export const useManufacturerLogoAsset = (source: ManufacturerLogoSource | undefined) => {
  const slotRef = useRef<HTMLDivElement>(null);
  const cacheKey = source?.cacheKey;
  const load = source?.load;
  const cached = cacheKey ? getCachedManufacturerLogoAsset(cacheKey) : undefined;
  const [resolved, setResolved] = useState<ResolvedLogoAsset | undefined>(() =>
    cacheKey && cached ? { cacheKey, asset: cached } : undefined,
  );

  useEffect(() => {
    if (!cacheKey || !load) return;

    const cachedAsset = getCachedManufacturerLogoAsset(cacheKey);
    if (cachedAsset) {
      setResolved({ cacheKey, asset: cachedAsset });
      return;
    }

    let live = true;
    const start = () => {
      void loadManufacturerLogoAsset({ cacheKey, load }).then((asset) => {
        if (live) setResolved({ cacheKey, asset });
      });
    };
    const stop =
      slotRef.current && typeof IntersectionObserver !== "undefined"
        ? observeLogo(slotRef.current, start)
        : undefined;
    if (!stop) start();
    return () => {
      stop?.();
      live = false;
    };
  }, [cacheKey, load]);

  return { slotRef, asset: cacheKey && resolved?.cacheKey === cacheKey ? resolved.asset : cached };
};
