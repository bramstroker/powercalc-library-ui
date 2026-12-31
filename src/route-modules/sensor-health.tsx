import type { LinksFunction, MetaFunction } from "react-router";

import { analyticsPage } from "../components/analytics/AnalyticsSnapshot";
import { SensorHealth } from "../components/analytics/outcomes/SensorHealth";
import { analyticsLoader } from "../loaders/analyticsLoader";
import { prerenderedOrLiveClientLoader, revalidateCollection } from "../loaders/clientLoader";
import { apiPreconnectLinks } from "../seo/apiLinks";
import { createPageMeta } from "../seo/meta";

const loadReport = analyticsLoader("sensors");
export const loader = loadReport;
export const clientLoader = prerenderedOrLiveClientLoader(loadReport);
export const shouldRevalidate = revalidateCollection;

export const links: LinksFunction = () => apiPreconnectLinks;

export const meta: MetaFunction = () =>
  createPageMeta({
    path: "/analytics/sensor-health",
    title: "Sensor health",
    description:
      "Explore Powercalc sensor states, configuration entries, repairs and profile downloads.",
  });

export default analyticsPage(SensorHealth);
