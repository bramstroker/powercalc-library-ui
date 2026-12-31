import type { LinksFunction, MetaFunction } from "react-router";

import { analyticsPage } from "../components/analytics/AnalyticsSnapshot";
import { Discovery } from "../components/analytics/outcomes/Discovery";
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
    path: "/analytics/discovery",
    title: "Discovery",
    description: "Explore automatic discovery outcomes and saved suggestions in Powercalc.",
  });

export default analyticsPage(Discovery);
