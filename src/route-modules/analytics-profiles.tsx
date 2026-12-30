import type { LinksFunction, MetaFunction } from "react-router";

import { Profiles } from "../components/analytics/Profiles";
import { libraryPreloadLinks } from "../seo/apiLinks";
import { createPageMeta } from "../seo/meta";

export const links: LinksFunction = () => libraryPreloadLinks;

export const meta: MetaFunction = () =>
  createPageMeta({
    path: "/analytics/profiles",
    title: "Profile usage",
    description:
      "Compare Powercalc profiles by sensor count and the share of reporting installations using each model.",
  });

export default Profiles;
