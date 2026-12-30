import type { LinksFunction, MetaFunction } from "react-router";

import { analyticsPage } from "../components/analytics/AnalyticsSnapshot";
import { SensorDimensions } from "../components/analytics/sensors/SensorDimensions";
import { getSensorDimension, sensorDimensionTitle } from "../config/sensorDimensions.mjs";
import { analyticsLoader } from "../loaders/analyticsLoader";
import { prerenderedOrLiveClientLoader, revalidateCollection } from "../loaders/clientLoader";
import { apiPreconnectLinks } from "../seo/apiLinks";
import { createPageMeta } from "../seo/meta";

const loadReport = analyticsLoader("sensors");
export const loader = loadReport;
export const clientLoader = prerenderedOrLiveClientLoader(loadReport);
export const shouldRevalidate = revalidateCollection;

export const links: LinksFunction = () => apiPreconnectLinks;

export const meta: MetaFunction = ({ params }) => {
  const dimension = params.dimension;
  if (!dimension) {
    return createPageMeta({
      path: "/analytics/sensor-dimensions",
      title: "Sensor usage",
      description:
        "Compare Powercalc sensor counts and installation shares by device type, calculation strategy and source.",
    });
  }

  const knownDimension = getSensorDimension(dimension);
  const title = sensorDimensionTitle(dimension);
  return createPageMeta({
    path: `/analytics/sensor-dimensions/${encodeURIComponent(dimension)}`,
    title: `${title} sensor usage`,
    description: knownDimension
      ? `${knownDimension.description}. Explore Powercalc usage by ${title.toLowerCase()}.`
      : "The requested Powercalc sensor statistics dimension could not be found.",
    noIndex: !knownDimension,
  });
};

export default analyticsPage(SensorDimensions);
