import type { LinksFunction, MetaFunction } from "react-router";

import { analyticsPage } from "../components/analytics/AnalyticsSnapshot";
import { Profiles } from "../components/analytics/Profiles";
import { analyticsLoader } from "../loaders/analyticsLoader";
import { prerenderedOrLiveClientLoader, revalidateCollection } from "../loaders/clientLoader";
import { apiPreconnectLinks } from "../seo/apiLinks";
import { createPageMeta } from "../seo/meta";

const loadReport = analyticsLoader("profiles");
export const loader = loadReport;
export const clientLoader = prerenderedOrLiveClientLoader(loadReport);
export const shouldRevalidate = revalidateCollection;

export const links: LinksFunction = () => apiPreconnectLinks;

export const meta: MetaFunction = () =>
  createPageMeta({
    path: "/analytics/profiles",
    title: "Profile usage",
    description:
      "Compare Powercalc profiles by sensor count and the share of reporting installations using each model.",
  });

export default analyticsPage(Profiles);
