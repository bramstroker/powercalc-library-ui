import { Link } from "@mui/material";
import { useState } from "react";
import { Link as RouterLink } from "react-router";

import { useLibrary } from "../../../context/LibraryContext";
import { DirectoryHeader } from "../../shared/directory/DirectoryHeader";
import { PageBreadcrumbs } from "../../shared/PageBreadcrumbs";
import { RankingTable } from "../../shared/RankingTable";
import { ResourceLink } from "../../shared/ResourceLink";
import { ResultsSelect } from "../history/HistoryControls";

export const TopMeasureDevices = () => {
  const { powerProfiles, total } = useLibrary();
  const [limit, setLimit] = useState(10);
  const counts = new Map<string, number>();
  let recorded = 0;
  for (const { measureDevice } of powerProfiles) {
    if (!measureDevice) continue;
    recorded++;
    counts.set(measureDevice, (counts.get(measureDevice) ?? 0) + 1);
  }
  const rows = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "en"));
  return (
    <>
      <PageBreadcrumbs
        items={[
          { label: "Home", to: "/" },
          { label: "Measurement quality", to: "/measurement-quality" },
          { label: "Power meters" },
        ]}
      />
      <DirectoryHeader
        title="Most-used power meters"
        summary={
          <>
            {recorded} of {total} profiles record a meter. Names may vary for the same meter.
            Frequency of use says nothing about accuracy. Shares include all profiles.
          </>
        }
        actions={<ResultsSelect limit={limit} setLimit={setLimit} />}
      />
      <RankingTable
        title="Most-used power meters"
        nameLabel="Power meter"
        countLabel="Profiles"
        shareLabel="Share of library"
        rows={rows.slice(0, limit || undefined).map(([name, count]) => ({
          id: name,
          count,
          share: ((100 * count) / total).toFixed(1) + "%",
          name: (
            <Link component={RouterLink} to={"/?measureDevice=" + encodeURIComponent(name)}>
              {name}
            </Link>
          ),
        }))}
      />
      <ResourceLink to="/statistics/coverage">Library coverage</ResourceLink>
    </>
  );
};
