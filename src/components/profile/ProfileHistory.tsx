import { Alert, Box, Button, Link, Stack, Typography } from "@mui/material";
import { useInfiniteQuery } from "@tanstack/react-query";

import type { LibraryChange, LibraryProfileChange } from "../../api/library.api";
import { fetchProfileHistory } from "../../api/profileDetails.api";
import type { PowerProfile } from "../../types/PowerProfile";
import { formatDateUtc } from "../../utils/dateFormat";
import { safeGithubPullRequestUrl } from "../../utils/externalUrls";
import { humanizeIdentifier } from "../../utils/profilePresentation";
import { measurementLabel } from "../library/changes/changeFields";
import { ContributorLinks } from "../library/changes/ContributorLinks";

const titles = new Map([
  ["profile_added", "Profile added"],
  ["measurement_updated", "Measurements updated"],
  ["profile_updated", "Profile updated"],
  ["profile_corrected", "Profile corrected"],
  ["profile_moved", "Profile moved"],
  ["profile_removed", "Profile removed"],
]);

const fieldName = (field: string) =>
  measurementLabel(field) ??
  (field === "model.json" ? "Profile settings" : humanizeIdentifier(field));

const HistoryEntry = ({ item, change }: { item: LibraryChange; change: LibraryProfileChange }) => {
  const date = new Date(item.occurred_at);
  const url = safeGithubPullRequestUrl(item.source.pull_request_url);
  const pr = "Pull request #" + item.source.pull_request_number;
  const previous = change.previous_profile;
  const fields = [...new Set((change.changed_fields ?? []).map(fieldName))];
  return (
    <Box
      component="li"
      sx={{
        position: "relative",
        pl: 2.5,
        pb: 2.5,
        borderLeft: 1,
        borderColor: "divider",
        "&:last-child": { pb: 0, borderColor: "transparent" },
        "&::before": {
          content: '""',
          position: "absolute",
          width: 10,
          height: 10,
          borderRadius: "50%",
          bgcolor: "primary.main",
          left: -5.5,
          top: 6,
        },
      }}
    >
      <Stack direction="row" sx={{ alignItems: "baseline", flexWrap: "wrap", columnGap: 1.5 }}>
        <Typography component="h3" variant="subtitle2" sx={{ fontWeight: 700 }}>
          {titles.get(change.type) ?? humanizeIdentifier(change.type)}
        </Typography>
        {Number.isFinite(date.getTime()) && (
          <Typography
            component="time"
            dateTime={item.occurred_at}
            variant="caption"
            color="text.secondary"
          >
            {formatDateUtc(date)}
          </Typography>
        )}
      </Stack>
      {previous && (
        <div>
          Previously {previous.manufacturer.full_name} {previous.id}
        </div>
      )}
      <div>{item.summary}</div>
      {fields.length > 0 && (
        <Typography component="div" variant="body2" color="text.secondary" sx={{ my: 0.5 }}>
          {fields.join(" · ")}
        </Typography>
      )}
      <div>
        {url ? (
          <Link href={url} target="_blank" rel="noopener noreferrer">
            {pr}
          </Link>
        ) : (
          pr
        )}
        {" · "}
        <ContributorLinks change={item} />
      </div>
    </Box>
  );
};

export const ProfileHistory = ({ profile }: { profile: PowerProfile }) => {
  const { manufacturer, modelId, createdAt, measurementUpdatedAt } = profile;
  const history = useInfiniteQuery({
    queryKey: ["profile-history", manufacturer.dirName, modelId],
    initialPageParam: null as string | null,
    queryFn: ({ pageParam, signal }) => fetchProfileHistory(profile, pageParam, signal),
    getNextPageParam: (last, _pages, _param, params) =>
      last.next_cursor && !params.includes(last.next_cursor) ? last.next_cursor : undefined,
    retry: false,
  });
  const entries =
    history.data?.pages.flatMap((page) =>
      page.items.flatMap((item) => {
        const change = item.changes.find(
          ({ profile: affected }) =>
            affected.manufacturer.dir_name === manufacturer.dirName && affected.id === modelId,
        );
        return change ? [{ item, change }] : [];
      }),
    ) ?? [];
  const retry = () => (history.isFetchNextPageError ? history.fetchNextPage() : history.refetch());
  return (
    <Stack spacing={2}>
      <Box>
        <h2>Profile history</h2>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          {Number.isFinite(createdAt.getTime()) && <>Added {formatDateUtc(createdAt)}. </>}
          {measurementUpdatedAt && (
            <>Last measurement update {formatDateUtc(measurementUpdatedAt)}. </>
          )}
          Open a merged pull request to see the original changes.
        </Typography>
      </Box>
      {entries.length > 0 && (
        <Box component="ol" aria-label="Profile changes" sx={{ listStyle: "none", pl: 1 }}>
          {entries.map(({ item, change }) => (
            <HistoryEntry key={item.id} item={item} change={change} />
          ))}
        </Box>
      )}
      {history.isFetching && <span role="status">Loading history…</span>}
      {history.isError ? (
        <Alert severity="warning" action={<Button onClick={() => void retry()}>Retry</Button>}>
          {entries.length ? "Could not load older changes." : "Could not load profile history."}
        </Alert>
      ) : (
        <>
          {!entries.length && !history.isFetching && (
            <div>
              {history.hasNextPage
                ? "No changes for this profile in the history checked so far."
                : "No merged pull requests found for this model ID."}
            </div>
          )}
          {history.hasNextPage && (
            <Button
              variant="outlined"
              sx={{ alignSelf: "flex-start" }}
              disabled={history.isFetching}
              onClick={() => void history.fetchNextPage()}
            >
              Load older changes
            </Button>
          )}
        </>
      )}
    </Stack>
  );
};
