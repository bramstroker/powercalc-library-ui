import { Suspense } from "react";
import type { MetaFunction } from "react-router";

import { CustomComparison } from "../components/comparison/CustomComparison";
import { PageBreadcrumbs } from "../components/shared/PageBreadcrumbs";
import { useHydrated } from "../hooks/useHydratedSearchParams";
import { createPageMeta } from "../seo/meta";
import { CUSTOM_COMPARISON } from "../utils/comparisonSelection";

export const meta: MetaFunction = () =>
  createPageMeta({
    path: CUSTOM_COMPARISON,
    title: "Compare devices",
    description:
      "Compare two to four Powercalc profiles side by side using the same daily schedule and electricity rate.",
  });

const CustomComparisonRoute = () => {
  const hydrated = useHydrated();
  const loading = <p role="status">Loading comparison…</p>;
  return (
    <>
      <PageBreadcrumbs
        items={[
          { label: "Home", to: "/" },
          { label: "Comparisons", to: "/compare" },
          { label: "Compare devices" },
        ]}
      />
      <Suspense fallback={loading}>{hydrated ? <CustomComparison /> : loading}</Suspense>
    </>
  );
};
export default CustomComparisonRoute;
