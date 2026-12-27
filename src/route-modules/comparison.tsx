import type { LoaderFunctionArgs, MetaFunction } from "react-router";
import { useLoaderData } from "react-router";

import { DeviceComparison } from "../components/profile/DeviceComparison";
import { comparisons } from "../config/comparisons.mjs";
import { prerenderedOrLiveClientLoader } from "../loaders/clientLoader";
import { libraryQuery } from "../queries/library.query";
import { queryClient } from "../queryClient";
import { createPageMeta } from "../seo/meta";
import type { PowerProfile } from "../types/PowerProfile";
import { belongsToComparison, deviceLink, type ComparisonGroup } from "../utils/energy";

const isGroup = (group?: string): group is ComparisonGroup =>
  !!group && Object.hasOwn(comparisons, group);

const cohortFor = (group: ComparisonGroup, profile: PowerProfile) => {
  if (group === "ikea-vs-hue")
    return profile.manufacturer.dirName === "ikea" ? "IKEA" : "Philips Hue";
  if (group === "zigbee-vs-wifi")
    return profile.deviceSpecs?.connectivity?.includes("zigbee") ? "Zigbee" : "Wi-Fi";
  return undefined;
};

const loadComparison = async ({ params }: LoaderFunctionArgs) => {
  const group = params.group;
  if (!isGroup(group)) {
    throw new Response("Unknown comparison", { status: 404 });
  }

  const { powerProfiles } = await queryClient.ensureQueryData(libraryQuery());
  const lights = ["philips-hue", "smart-bulbs", "ikea-vs-hue"].includes(group);
  const devices = powerProfiles.flatMap((profile) => {
    if (!belongsToComparison(profile, group)) return [];
    const standby = group === "robot-vacuums" ? profile.dockedIdlePower : profile.standbyPower;
    if (standby == null) return [];
    return [
      {
        ...deviceLink(profile),
        standby,
        estimated: group !== "robot-vacuums" && Boolean(profile.standbyPowerEstimated),
        on: profile.standbyPowerOn,
        voltage: profile.mainsVoltage,
        sockets: lights ? profile.deviceSpecs?.socket : undefined,
        form: group === "philips-hue" ? profile.deviceSpecs?.formFactor : undefined,
        peak: group === "philips-hue" ? profile.maxPower : undefined,
        cohort: cohortFor(group, profile),
        connectivity: profile.deviceSpecs?.connectivity ?? [],
      },
    ];
  });
  return { ...comparisons[group], group, devices };
};

export const loader = loadComparison;
export const clientLoader = prerenderedOrLiveClientLoader(loadComparison);
export type ComparisonData = Awaited<ReturnType<typeof loadComparison>>;

export const meta: MetaFunction<typeof loader> = ({ loaderData, location }) => {
  if (!loaderData)
    return createPageMeta({
      path: location.pathname,
      title: "Comparison not found",
      noIndex: true,
    });
  const { group, title, description, devices } = loaderData;
  return createPageMeta({
    path: `/compare/${group}`,
    title,
    titleSuffix: "Powercalc",
    description,
    noIndex: !devices.length,
  });
};

const ComparisonRoute = () => {
  const data = useLoaderData<typeof loader>();
  return <DeviceComparison key={data.group} {...data} />;
};

export default ComparisonRoute;
