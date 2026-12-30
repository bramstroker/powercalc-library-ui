import { useQuery } from "@tanstack/react-query";

import type { DownloadLink } from "../../api/profileDetails.api";

import { parseCurves } from "./curves";

export const variantFiles = (data: DownloadLink[], subProfile?: string) => {
  const prefix = subProfile ? subProfile + "/" : "";
  return data
    .filter((f) => f.path.startsWith(prefix))
    .map((f) => ({ ...f, path: f.path.slice(prefix.length) }));
};

const loadCurves = async (file: DownloadLink, signal: AbortSignal) => {
  const response = await fetch(file.url, { signal });
  if (!response.ok) throw new Error("Unable to load power measurements");
  const text =
    file.path.endsWith(".gz") && response.body
      ? await new Response(response.body.pipeThrough(new DecompressionStream("gzip"))).text()
      : await response.text();
  return parseCurves(text);
};

export const lightModes = (files: DownloadLink[]) =>
  ["color_temp", "hs", "brightness", "effect"].flatMap((mode) => {
    const plain = files.find((f) => f.path === mode + ".csv");
    const compressed =
      typeof DecompressionStream === "function"
        ? files.find((f) => f.path === mode + ".csv.gz")
        : undefined;
    const file = compressed ? { ...compressed, fallback: plain } : plain;
    return file ? [{ mode, file }] : [];
  });

export const useCurves = (file?: DownloadLink & { fallback?: DownloadLink }) =>
  useQuery({
    queryKey: ["profile-curve", file?.url],
    enabled: !!file,
    queryFn: async ({ signal }) => {
      if (!file) return [];
      if (!file.fallback) return loadCurves(file, signal);
      try {
        const curves = await loadCurves(file, signal);
        if (curves.length) return curves;
      } catch (error) {
        if (signal.aborted) throw error;
      }
      return loadCurves(file.fallback, signal);
    },
    retry: false,
    staleTime: Infinity,
  });
