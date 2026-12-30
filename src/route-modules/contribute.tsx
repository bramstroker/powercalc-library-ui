import type { MetaFunction } from "react-router";

import { Contribute } from "../components/content/Contribute";
import { createPageMeta } from "../seo/meta";

export const meta: MetaFunction = () =>
  createPageMeta({
    path: "/contribute",
    title: "Contribute a device profile",
    description:
      "Measure a device you own and contribute its power profile to Powercalc, or request a light profile for your exact model.",
  });

export default Contribute;
