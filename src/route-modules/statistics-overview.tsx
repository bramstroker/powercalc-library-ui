import type { LinksFunction, MetaFunction } from "react-router";

import { analyticsPage } from "../components/analytics/AnalyticsSnapshot";
import { StatisticsOverview } from "../components/statistics/StatisticsOverview";
import { analyticsLoader } from "../loaders/analyticsLoader";
import { prerenderedOrLiveClientLoader, revalidateCollection } from "../loaders/clientLoader";
import { libraryPreloadLinks } from "../seo/apiLinks";
import { createPageMeta } from "../seo/meta";

export const meta: MetaFunction = () =>
  createPageMeta({
    path: "/statistics",
    title: "Project statistics",
    description: "Explore Powercalc profile rankings, library coverage, and contribution trends.",
  });

const loadReport = analyticsLoader("statistics");
export const loader = loadReport;
export const clientLoader = prerenderedOrLiveClientLoader(loadReport);
export const shouldRevalidate = revalidateCollection;
export const links: LinksFunction = () => libraryPreloadLinks;
export default analyticsPage(({ dates }) => <StatisticsOverview today={dates.today} />);
