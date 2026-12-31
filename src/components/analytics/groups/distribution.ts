import type { GroupSize } from "../../../api/analytics.api";

export const binWidths = [1, 5, 10] as const;
export type BinWidth = (typeof binWidths)[number];

export const parseBinWidth = (value: string | null) =>
  binWidths.find((width) => String(width) === value) ?? 1;

export const groupDistribution = (rows: GroupSize[], width: BinWidth) => {
  const sizes = rows
    .filter((row) => row.count > 0 && row.group_size > 0)
    .sort((a, b) => a.group_size - b.group_size);
  if (!sizes.length) return null;

  const total = sizes.reduce((n, row) => n + row.count, 0);
  const members = sizes.reduce((n, row) => n + row.count * row.group_size, 0);
  const largest = sizes[sizes.length - 1].group_size;
  // Look up a one-based rank without expanding a row into thousands of groups.
  const atRank = (rank: number) => {
    for (const row of sizes) {
      rank -= row.count;
      if (rank <= 0) return row.group_size;
    }
    return largest;
  };
  const median = (atRank(Math.floor((total + 1) / 2)) + atRank(Math.ceil((total + 1) / 2))) / 2;

  const limit = 10;
  const bins = Array.from(
    { length: Math.min(limit + 1, Math.ceil(largest / width)) },
    (_, index) => {
      const from = index * width + 1;
      const label =
        index === limit ? `${from}+` : width === 1 ? String(from) : `${from}–${from + width - 1}`;
      return { label, count: 0 };
    },
  );
  for (const row of sizes) {
    bins[Math.min(limit, Math.floor((row.group_size - 1) / width))].count += row.count;
  }
  return { total, median, mean: members / total, p90: atRank(Math.ceil(total * 0.9)), bins, sizes };
};
