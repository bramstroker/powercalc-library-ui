import type { MetaFunction } from "react-router";

import { About } from "../components/content/About";
import { createPageMeta } from "../seo/meta";

export const meta: MetaFunction = () =>
  createPageMeta({
    path: "/about",
    title: "About the data",
    description:
      "Learn how Powercalc sources and updates device profiles, how to credit the data under CC BY 4.0 and how optional analytics protect privacy.",
  });

export default About;
