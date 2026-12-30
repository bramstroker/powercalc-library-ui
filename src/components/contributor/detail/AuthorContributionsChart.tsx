import { Box, Stack, Typography } from "@mui/material";

import { formatDateUtc } from "../../../utils/dateFormat";
import { plural } from "../../../utils/plural";

const months = Array.from({ length: 12 }, (_, index) =>
  formatDateUtc(new Date(Date.UTC(2000, index)), { month: "long" }),
);

export const AuthorContributionsChart = ({ dates }: { dates: readonly Date[] }) => {
  if (!dates.length) return null;

  // Use UTC for both the calendar and the labels so the static and hydrated pages agree.
  const counts = new Map<number, number>();
  for (const date of dates) {
    const key = date.getUTCFullYear() * 12 + date.getUTCMonth();
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const first = Math.min(...counts.keys());
  const last = Math.max(...counts.keys());
  const startYear = Math.floor(first / 12);
  const years = Array.from(
    { length: Math.floor(last / 12) - startYear + 1 },
    (_, i) => startYear + i,
  );

  return (
    <Box component="section" aria-labelledby="activity-heading">
      <Stack
        direction="row"
        sx={{
          alignItems: "baseline",
          justifyContent: "space-between",
          flexWrap: "wrap",
          columnGap: 1,
        }}
      >
        <Typography id="activity-heading" component="h2" sx={{ fontWeight: 700 }}>
          Activity
        </Typography>
        {first !== last && (
          <Typography variant="caption" color="text.secondary">
            Profiles per month
          </Typography>
        )}
      </Stack>
      {first === last ? (
        <Typography variant="body2" sx={{ mt: 1 }}>
          {plural(dates.length, "profile")} in{" "}
          {formatDateUtc(dates[0], { month: "long", year: "numeric" })}
        </Typography>
      ) : (
        <Box
          component="table"
          aria-label="Profiles added per month"
          sx={{
            width: "100%",
            tableLayout: "fixed",
            borderSpacing: "3px 2px",
            fontSize: "0.6875rem",
            lineHeight: 1.45,
            textAlign: "center",
            "& th": { color: "text.secondary", fontWeight: 500, p: 0 },
            "& th:first-of-type": { width: "3.1em", textAlign: "left" },
            "& td": { p: 0, borderRadius: "3px", fontWeight: 700 },
            "& .empty": { bgcolor: "action.selected" },
            "& .low": { bgcolor: "#c8e8e4", color: "#103936" },
            "& .medium": { bgcolor: "#69c9bc", color: "#082d2a" },
            "& .high": { bgcolor: "#08776e", color: "#fff" },
          }}
        >
          <thead>
            <tr>
              <th scope="col">Year</th>
              {months.map((month) => (
                <th key={month} scope="col" aria-label={month}>
                  {month[0]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {years.map((year) => (
              <tr key={year}>
                <th scope="row">{year}</th>
                {months.map((month, index) => {
                  const key = year * 12 + index;
                  if (key < first || key > last) return <td key={month} />;
                  const count = counts.get(key) ?? 0;
                  const label = month + " " + year + " · " + plural(count, "profile");
                  return (
                    <td
                      key={month}
                      className={
                        count === 0 ? "empty" : count === 1 ? "low" : count < 4 ? "medium" : "high"
                      }
                      aria-label={label}
                      title={label}
                    >
                      {count || null}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </Box>
      )}
    </Box>
  );
};
