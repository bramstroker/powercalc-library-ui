import { useQuery } from "@tanstack/react-query";

import type { DownloadLink } from "../../api/profileDetails.api";
import { graphFilesQuery } from "../../queries/profileDetails.query";
import type { PowerProfile } from "../../types/PowerProfile";

import { curveAxes, nearest, ordered } from "./curves";
import { lightModes, useCurves, variantFiles } from "./lightCurves";

// The calculator and graph share the same measurement files.
export const useLightSetting = (
  profile: PowerProfile,
  variant: string | undefined,
  enabled: boolean,
  params: URLSearchParams,
  initialData?: DownloadLink[],
) => {
  const files = useQuery({ ...graphFilesQuery(profile), initialData, enabled, retry: false });
  const modes = lightModes(variantFiles(files.data ?? [], variant));
  const white = modes.find((m) => m.mode === "color_temp");
  // For color-only bulbs show the actual hue and saturation at the measured brightness.
  const brightness =
    modes.find((m) => m.mode === "brightness") ??
    (!white ? modes.find((m) => m.mode === "hs") : undefined);
  const temperature = useCurves(enabled ? white?.file : undefined);
  const plain = useCurves(
    enabled && (!white || (!temperature.isLoading && !temperature.data?.length))
      ? brightness?.file
      : undefined,
  );
  const curves = temperature.data?.length ? temperature.data : (plain.data ?? []);
  const axes = curveAxes(
    curves,
    Number(params.get("kelvin")) || 2700,
    Number(params.get("hue")) || 0,
    Number(params.get("saturation")) || 0,
  );
  const curve = curves.find(
    (c) => c.kelvin === axes.kelvin && c.hue === axes.hue && c.saturation === axes.saturation,
  );
  const samples = curve?.samples.filter((s) => s.level > 0) ?? [];
  const levels = ordered(samples.map((s) => s.level));
  const requested = Number(params.get("brightness"));
  const target = requested >= 1 && requested <= 100 ? Math.round(requested) : 75;
  const level = levels.length ? nearest(levels, target) : undefined;
  const measured = samples.find((s) => s.level === level)?.watts;
  const loading = enabled && (files.isLoading || temperature.isLoading || plain.isLoading);
  // A catalogue peak covering several strip lengths cannot describe the chosen length.
  const peak =
    !profile.subProfileCount && profile.maxPower != null && profile.maxPower > 0
      ? profile.maxPower
      : undefined;
  return {
    loading,
    brightness: target,
    mode: temperature.data?.length ? white?.mode : brightness?.mode,
    ...axes,
    levels,
    level,
    watts: loading ? undefined : (measured ?? peak),
    atPeak: measured == null && peak != null,
  };
};
