import type { LinksFunction, MetaFunction } from "react-router";

import { analyticsPage } from "../components/analytics/AnalyticsSnapshot";
import { ProfileContributions } from "../components/statistics/history/ProfileContributions";
import { analyticsLoader } from "../loaders/analyticsLoader";
import { prerenderedOrLiveClientLoader, revalidateCollection } from "../loaders/clientLoader";
import { apiPreconnectLinks } from "../seo/apiLinks";
import { createPageMeta } from "../seo/meta";

const loadReport = analyticsLoader("contributions");
export const loader = loadReport;
export const clientLoader = prerenderedOrLiveClientLoader(loadReport);
export const shouldRevalidate = revalidateCollection;
export const links: LinksFunction = () => apiPreconnectLinks;

export const meta: MetaFunction = () =>
  createPageMeta({
    path: "/statistics/contributions",
    title: "Profile contributions",
    description:
      "Explore new profiles by week or month and the authors credited on those profiles.",
  });

export default analyticsPage(({ dates }) => <ProfileContributions today={dates.today} />);
