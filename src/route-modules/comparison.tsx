import type { LoaderFunctionArgs, MetaFunction } from "react-router";
import { useLoaderData } from "react-router";

import { DeviceComparison } from "../components/profile/DeviceComparison";
import { comparisons } from "../config/comparisons.mjs";
import { prerenderedOrLiveClientLoader, revalidateCollection } from "../loaders/clientLoader";
import { libraryQuery } from "../queries/library.query";
import { queryClient } from "../queryClient";
import { createPageMeta } from "../seo/meta";
import type { PowerProfile } from "../types/PowerProfile";
import { comparisonSummary } from "../utils/comparisonSummary";
import { belongsToComparison, comparisonWatts, type ComparisonGroup } from "../utils/energy";
import { profileProductName } from "../utils/profilePresentation";
import { profileSearchFields } from "../utils/profileSummary";
import { profilePath } from "../utils/urlSlugs.mjs";

const isGroup = (group?: string): group is ComparisonGroup =>
  !!group && Object.hasOwn(comparisons, group);

const cohortFor = (group: ComparisonGroup, profile: PowerProfile) => {
  if (group === "ikea-vs-hue")
    return profile.manufacturer.dirName === "ikea" ? "IKEA" : "Philips Hue";
  if (group === "zigbee-vs-wifi" || group === "wifi-vs-zigbee-bulbs")
    return profile.deviceSpecs?.connectivity?.includes("zigbee") ? "Zigbee" : "Wi-Fi";
  return undefined;
};

const loadComparison = async ({ params }: LoaderFunctionArgs) => {
  const group = params.group;
  if (!isGroup(group)) {
    throw new Response("Unknown comparison", { status: 404 });
  }

  const { powerProfiles } = await queryClient.ensureQueryData(libraryQuery());
  const showPeak = [
    "philips-hue",
    "hue-gu10",
    "ikea-tradfri",
    "smart-led-strips",
    "e27-filament-bulbs",
    "e14-candle-bulbs",
  ].includes(group);
  const devices = powerProfiles.flatMap((profile) => {
    const watts = comparisonWatts(profile, group);
    if (watts == null || !belongsToComparison(profile, group)) return [];
    return [
      {
        path: profilePath(profile.manufacturer.dirName, profile.modelId),
        name: profileProductName(profile) || profile.modelId,
        estimated: Boolean(profile.standbyPowerEstimated),
        ...profileSearchFields(profile),
        manufacturer: profile.manufacturer,
        aliases: profile.aliases,
        modelId: profile.modelId,
        deviceType: profile.deviceType,
        watts,
        on: profile.standbyPowerOn,
        hasVariants: profile.subProfileCount > 0 || undefined,
        peak: showPeak ? profile.maxPower : undefined,
        cohort: cohortFor(group, profile),
      },
    ];
  });
  return {
    ...comparisons[group],
    group,
    devices,
    showPeak,
    summary: comparisonSummary(group, devices),
  };
};

export const loader = loadComparison;
export const shouldRevalidate = revalidateCollection;
export const clientLoader = prerenderedOrLiveClientLoader(loadComparison);
export type ComparisonData = Awaited<ReturnType<typeof loadComparison>>;

export const meta: MetaFunction<typeof loader> = ({ loaderData, location }) => {
  if (!loaderData)
    return createPageMeta({
      path: location.pathname,
      title: "Comparison not found",
      noIndex: true,
    });
  const { group, title, description, devices, summary } = loaderData;
  return createPageMeta({
    path: `/compare/${group}`,
    title,
    titleSuffix: "Powercalc",
    description: summary ?? description,
    noIndex: !devices.length,
  });
};

const ComparisonRoute = () => {
  const data = useLoaderData<typeof loader>();
  return <DeviceComparison key={data.group} {...data} />;
};

export default ComparisonRoute;
