export const addUTCDays = (date: Date, days: number) => {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
};

export const analyticsDates = (now = new Date()) => {
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const start = new Date(today);
  start.setUTCMonth(start.getUTCMonth() - 3);
  // May 31 minus three months should land on the last day of February.
  if (start.getUTCDate() !== today.getUTCDate()) start.setUTCDate(0);
  // Both ends are inclusive. Omit the partial day from the installation trends.
  return { today, start, fromUTC: addUTCDays(today, -30), toUTC: addUTCDays(today, -1) };
};
