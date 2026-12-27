import type { LoaderFunctionArgs, MetaFunction } from "react-router";
import { useLoaderData } from "react-router";

import { DeviceComparison } from "../components/profile/DeviceComparison";
import { prerenderedOrLiveClientLoader } from "../loaders/clientLoader";
import { libraryQuery } from "../queries/library.query";
import { queryClient } from "../queryClient";
import { createPageMeta } from "../seo/meta";
import { comparisonGroup, deviceLink } from "../utils/energy";

const comparisons = {
  "smart-plugs": {
    title: "Smart plug power consumption",
    description:
      "Compare how much power smart plugs use with the switch on and off. Estimate the annual cost of the plug itself, excluding connected appliances.",
  },
  "echo-vs-nest": {
    title: "Amazon Echo vs Google Nest standby power",
    description:
      "Compare standby power and annual electricity costs for Amazon Echo and Google Nest speakers and displays. Playback and other active use are excluded.",
  },
};

const loadComparison = async ({ params }: LoaderFunctionArgs) => {
  const group = params.group;
  if (group !== "smart-plugs" && group !== "echo-vs-nest") {
    throw new Response("Unknown comparison", { status: 404 });
  }

  const { powerProfiles } = await queryClient.ensureQueryData(libraryQuery());
  const devices = powerProfiles.flatMap((profile) => {
    if (comparisonGroup(profile) !== group || profile.standbyPower == null) return [];
    return [
      {
        ...deviceLink(profile),
        standby: profile.standbyPower,
        on: profile.standbyPowerOn,
        voltage: profile.mainsVoltage,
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
