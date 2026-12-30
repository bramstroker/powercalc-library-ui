import { HydrationBoundary } from "@tanstack/react-query";
import { startTransition, useEffect, useState, type ComponentType } from "react";
import { useLoaderData } from "react-router";

import type { analyticsLoader } from "../../loaders/analyticsLoader";
import { analyticsDates } from "../../queries/analyticsDates";

type Snapshot = Awaited<ReturnType<ReturnType<typeof analyticsLoader>>>;

export const analyticsPage = (Report: ComponentType<Pick<Snapshot, "dates" | "names">>) => {
  const AnalyticsPage = () => {
    const { state, dates: snapshotDates, names } = useLoaderData<Snapshot>();
    const [dates, setDates] = useState(snapshotDates);
    // A cached document can cross a UTC day boundary. Keep the existing report
    // visible until queries for the new default period have resolved.
    useEffect(() => {
      const current = analyticsDates();
      if (current.today.getTime() !== snapshotDates.today.getTime())
        startTransition(() => setDates(current));
    }, [snapshotDates]);
    return (
      <HydrationBoundary state={state}>
        <Report dates={dates} names={names} />
      </HydrationBoundary>
    );
  };
  return AnalyticsPage;
};
