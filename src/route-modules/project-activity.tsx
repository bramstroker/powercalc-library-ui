import type { LinksFunction, MetaFunction } from "react-router";

import { analyticsPage } from "../components/analytics/AnalyticsSnapshot";
import { ProjectHistory } from "../components/statistics/history/ProjectHistory";
import { analyticsLoader } from "../loaders/analyticsLoader";
import { prerenderedOrLiveClientLoader, revalidateCollection } from "../loaders/clientLoader";
import { apiPreconnectLinks } from "../seo/apiLinks";
import { createPageMeta } from "../seo/meta";

const loadReport = analyticsLoader("activity");
export const loader = loadReport;
export const clientLoader = prerenderedOrLiveClientLoader(loadReport);
export const shouldRevalidate = revalidateCollection;
export const links: LinksFunction = () => apiPreconnectLinks;

export const meta: MetaFunction = () =>
  createPageMeta({
    path: "/statistics/activity",
    title: "GitHub activity",
    description:
      "Track Powercalc pull requests, stars, contributors, commits, releases and forks by month.",
  });

export default analyticsPage(({ dates }) => <ProjectHistory today={dates.today} activity />);
