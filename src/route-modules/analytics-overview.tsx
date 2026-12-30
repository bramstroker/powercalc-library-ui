import type { LinksFunction, MetaFunction } from "react-router";

import { AnalyticsOverview } from "../components/analytics/AnalyticsOverview";
import { apiPreconnectLinks } from "../seo/apiLinks";
import { createPageMeta } from "../seo/meta";

export const links: LinksFunction = () => apiPreconnectLinks;

export const meta: MetaFunction = () =>
  createPageMeta({
    path: "/analytics",
    title: "Usage analytics",
    description:
      "Explore profiles, sensors and software versions in Home Assistant installations that share Powercalc analytics.",
  });

export default AnalyticsOverview;
