import { addUTCDays } from "../../../queries/analyticsDates";
import type { PowerProfile } from "../../../types/PowerProfile";

import { isoDay, monthRange } from "./history";

type Entry = Pick<PowerProfile, "createdAt" | "authors">;
type Group = "week" | "month";

const startOf = (date: Date, group: Group) =>
  group === "week"
    ? addUTCDays(date, -((date.getUTCDay() + 6) % 7))
    : new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));

export const contributionSeries = (
  profiles: Entry[],
  today: Date,
  selection: string | null,
  group: Group,
) => {
  const { years, value, period } = monthRange(today, selection);
  const recent = selection === "90d";
  const todayKey = isoDay(today);
  const dated = profiles.filter(
    (p) => Number.isFinite(p.createdAt.getTime()) && isoDay(p.createdAt) <= todayKey,
  );
  const first = dated.reduce(
    (earliest, p) => (p.createdAt < earliest ? p.createdAt : earliest),
    today,
  );
  const from = recent
    ? addUTCDays(today, -90)
    : value === "all"
      ? new Date(isoDay(first))
      : new Date(period.dates[0]);
  const endMonth = new Date(period.dates.at(-1)!);
  const to = recent
    ? addUTCDays(today, -1)
    : value === "all"
      ? today
      : new Date(Date.UTC(endMonth.getUTCFullYear(), endMonth.getUTCMonth() + 1, 0));
  const buckets = new Map<string, Entry[]>();
  for (
    let d = startOf(from, group);
    d <= to;
    d =
      group === "week"
        ? addUTCDays(d, 7)
        : new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1))
  ) {
    buckets.set(isoDay(d), []);
  }
  const fromDay = isoDay(from),
    toDay = isoDay(to);
  const entries = dated.filter(
    (p) => isoDay(p.createdAt) >= fromDay && isoDay(p.createdAt) <= toDay,
  );
  for (const p of entries) buckets.get(isoDay(startOf(p.createdAt, group)))?.push(p);
  return {
    years,
    value: recent ? "90d" : value,
    from: fromDay,
    to: toDay,
    entries,
    buckets,
  };
};

export const githubHandle = (name?: string) => name?.trim().replace(/^@/, "") ?? "";

export const credits = (entries: Entry[]) => {
  const authors = new Map<string, { name: string; count: number }>();
  let shared = 0,
    uncredited = 0;
  for (const p of entries) {
    const seen = new Set<string>();
    for (const author of p.authors) {
      const name = githubHandle(author.githubUsername);
      if (!name) continue;
      const key = name.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      const row = authors.get(key) ?? { name, count: 0 };
      row.count++;
      authors.set(key, row);
    }
    if (seen.size > 1) shared++;
    if (!seen.size) uncredited++;
  }
  return {
    shared,
    uncredited,
    authors: [...authors.values()].sort(
      (a, b) => b.count - a.count || a.name.localeCompare(b.name, "en"),
    ),
  };
};
