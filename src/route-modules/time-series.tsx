import type { LinksFunction, MetaFunction } from "react-router";

import { TimeSeries } from "../components/analytics/time-series/TimeSeries";
import { apiPreconnectLinks } from "../seo/apiLinks";
import { createPageMeta } from "../seo/meta";

export const links: LinksFunction = () => apiPreconnectLinks;

export const meta: MetaFunction = () =>
  createPageMeta({
    path: "/analytics/time-series",
    title: "Usage over time",
    description:
      "Track new Powercalc installations, analytics opt-ins and net changes in reported sensor counts over time.",
  });

export default TimeSeries;
