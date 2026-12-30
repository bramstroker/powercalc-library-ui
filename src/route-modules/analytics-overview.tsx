import type { LinksFunction, MetaFunction } from "react-router";

import { AnalyticsOverview } from "../components/analytics/AnalyticsOverview";
import { analyticsPage } from "../components/analytics/AnalyticsSnapshot";
import { analyticsLoader } from "../loaders/analyticsLoader";
import { prerenderedOrLiveClientLoader, revalidateCollection } from "../loaders/clientLoader";
import { apiPreconnectLinks } from "../seo/apiLinks";
import { createPageMeta } from "../seo/meta";

const loadReport = analyticsLoader("overview");
export const loader = loadReport;
export const clientLoader = prerenderedOrLiveClientLoader(loadReport);
export const shouldRevalidate = revalidateCollection;

export const links: LinksFunction = () => apiPreconnectLinks;

export const meta: MetaFunction = () =>
  createPageMeta({
    path: "/analytics",
    title: "Usage analytics",
    description:
      "Explore profiles, sensors and software versions in Home Assistant installations that share Powercalc analytics.",
  });

export default analyticsPage(AnalyticsOverview);
