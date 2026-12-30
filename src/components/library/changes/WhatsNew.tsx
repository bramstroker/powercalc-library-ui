import AddCircleIcon from "@mui/icons-material/AddCircle";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import UpdateIcon from "@mui/icons-material/Update";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  Link,
  Paper,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import { useMemo, useState } from "react";
import { Link as RouterLink } from "react-router";

import {
  fetchLibraryChanges,
  SUPPORTED_LIBRARY_CHANGE_TYPES,
  type LibraryChange,
  type LibraryChangesPage,
  type LibraryProfileChange,
  type SupportedLibraryChangeType,
} from "../../../api/library.api";
import { useLibrary } from "../../../context/LibraryContext";
import { useUrlSearchParams } from "../../../hooks/useUrlSearchParams";
import type { PowerProfile } from "../../../types/PowerProfile";
import { formatDateUtc } from "../../../utils/dateFormat";
import { safeGithubPullRequestUrl } from "../../../utils/externalUrls";
import { humanizeIdentifier } from "../../../utils/profilePresentation";
import { authorPath, profilePath, slugifyPathSegment } from "../../../utils/urlSlugs.mjs";
import { DeviceTypeIcon } from "../../profile/DeviceTypeIcon";
import { DirectoryHeader } from "../../shared/directory/DirectoryHeader";
import { PageBreadcrumbs } from "../../shared/PageBreadcrumbs";

interface WhatsNewProps {
  initialPage: LibraryChangesPage;
}

type VisibleProfileChange = LibraryProfileChange & { type: SupportedLibraryChangeType };
type VisibleLibraryChange = Omit<LibraryChange, "changes"> & { changes: VisibleProfileChange[] };
type ChangeTypeFilter = "all" | SupportedLibraryChangeType;

const CHANGE_TYPE_FILTERS: Array<{ value: ChangeTypeFilter; label: string }> = [
  { value: "all", label: "All changes" },
  { value: "profile_added", label: "Added profiles" },
  { value: "measurement_updated", label: "Updated measurements" },
];

const parseChangeTypeFilter = (value: string | null): ChangeTypeFilter =>
  value && SUPPORTED_LIBRARY_CHANGE_TYPES.includes(value as SupportedLibraryChangeType)
    ? (value as SupportedLibraryChangeType)
    : "all";

const isSupportedChange = (change: LibraryProfileChange): change is VisibleProfileChange =>
  SUPPORTED_LIBRARY_CHANGE_TYPES.includes(change.type as SupportedLibraryChangeType);

const visibleChanges = (
  pages: LibraryChangesPage[],
  filter: ChangeTypeFilter,
): VisibleLibraryChange[] =>
  pages.flatMap((page) =>
    page.items.flatMap((item) => {
      const changes = item.changes.filter(
        (change): change is VisibleProfileChange =>
          isSupportedChange(change) && (filter === "all" || change.type === filter),
      );
      return changes.length > 0 ? [{ ...item, changes }] : [];
    }),
  );

const dayLabel = (timestamp: string) => {
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? "Date unknown" : formatDateUtc(date);
};

const groupByDay = (changes: VisibleLibraryChange[]) => {
  const groups = new Map<string, VisibleLibraryChange[]>();
  for (const change of changes) {
    const day = dayLabel(change.occurred_at);
    groups.set(day, [...(groups.get(day) ?? []), change]);
  }
  return [...groups.entries()];
};

const changePresentation = (type: SupportedLibraryChangeType) =>
  type === "profile_added"
    ? { label: "New profile", color: "success" as const, icon: <AddCircleIcon /> }
    : { label: "Measurements updated", color: "primary" as const, icon: <UpdateIcon /> };

const ContributorLinks = ({ change }: { change: VisibleLibraryChange }) => {
  if (change.authors.length === 0) {
    return <Box component="span">a Powercalc contributor</Box>;
  }

  return change.authors.map((author, index) => (
    <Box component="span" key={author.github ?? `${author.name}-${index}`}>
      {index > 0 && ", "}
      {author.github ? (
        <Link
          component={RouterLink}
          to={authorPath(author.github)}
          prefetch="intent"
          underline="hover"
          sx={{ fontWeight: 700 }}
        >
          {author.name || author.github}
        </Link>
      ) : (
        <Box component="span" sx={{ color: "text.primary", fontWeight: 700 }}>
          {author.name}
        </Box>
      )}
    </Box>
  ));
};

const measurementLabels = new Map([
  ["standby_power", "Standby power"],
  ["standby_power_on", "Standby power on"],
  ["mains_voltage", "Mains voltage"],
  ["measure_device", "Power meter"],
  ["measure_device_firmware", "Meter firmware"],
  ["measure_method", "Measurement method"],
  ["measure_description", "Measurement notes"],
  ["measure_settings", "Measurement settings"],
  ["calculation_strategy", "Calculation strategy"],
  ["fixed_config", "Fixed power settings"],
  ["linear_config", "Linear power settings"],
  ["measurements.color_temp", "Color temperature readings"],
  ["measurements.hs", "Hue and saturation readings"],
  ["measurements.brightness", "Brightness readings"],
]);

const measurementChanges = (fields: string[]) => {
  const labels = fields.map(
    (field) =>
      measurementLabels.get(field) ??
      (field.startsWith("measurements.") || field === "lut.csv" ? "Measurement data" : undefined),
  );
  return [...new Set(labels)].filter(Boolean).join(" · ");
};

const ProfileChange = ({
  change,
  currentProfiles,
}: {
  change: VisibleProfileChange;
  currentProfiles: Map<string, PowerProfile>;
}) => {
  const presentation = changePresentation(change.type);
  const { profile } = change;
  const updates =
    change.type === "measurement_updated" && measurementChanges(change.changed_fields ?? []);
  const currentProfile = currentProfiles.get(
    `${slugifyPathSegment(profile.manufacturer.dir_name)}/${slugifyPathSegment(profile.id)}`,
  );
  const manufacturerDirName = currentProfile?.manufacturer.dirName ?? profile.manufacturer.dir_name;
  const manufacturerFullName =
    currentProfile?.manufacturer.fullName ?? profile.manufacturer.full_name;
  const modelId = currentProfile?.modelId ?? profile.id;
  const name = currentProfile?.name ?? profile.name;
  const deviceType = currentProfile?.deviceType ?? profile.device_type;

  return (
    <Box sx={{ alignItems: "flex-start", display: "flex", gap: 1.25, py: 0.75 }}>
      <Box
        sx={{
          color: change.type === "profile_added" ? "success.main" : "primary.main",
          flexShrink: 0,
          mt: 0.25,
        }}
      >
        {deviceType && <DeviceTypeIcon deviceType={deviceType} />}
      </Box>
      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <Stack direction="row" useFlexGap sx={{ alignItems: "center", flexWrap: "wrap", gap: 1 }}>
          <Link
            component={RouterLink}
            to={profilePath(manufacturerDirName, modelId)}
            prefetch="intent"
            underline="hover"
            sx={{ color: "text.primary", fontWeight: 700 }}
          >
            {manufacturerFullName} {modelId}
          </Link>
          <Chip
            size="small"
            variant="outlined"
            color={presentation.color}
            icon={presentation.icon}
            label={presentation.label}
          />
        </Stack>
        {updates && (
          <Typography variant="body2" sx={{ mt: 0.25 }}>
            {updates}
          </Typography>
        )}
        {(name || deviceType) && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
            {[name, deviceType && humanizeIdentifier(deviceType)].filter(Boolean).join(" · ")}
          </Typography>
        )}
      </Box>
    </Box>
  );
};

const PullRequestChange = ({
  change,
  currentProfiles,
}: {
  change: VisibleLibraryChange;
  currentProfiles: Map<string, PowerProfile>;
}) => {
  const pullRequestUrl = safeGithubPullRequestUrl(change.source.pull_request_url);
  const isBatch = change.changes.length > 5;
  const addedCount = change.changes.filter((item) => item.type === "profile_added").length;
  const updatedCount = change.changes.length - addedCount;
  const batchSummary = [
    addedCount > 0 && `${addedCount} new ${addedCount === 1 ? "profile" : "profiles"}`,
    updatedCount > 0 &&
      `Measurements updated for ${updatedCount} ${updatedCount === 1 ? "profile" : "profiles"}`,
  ]
    .filter(Boolean)
    .join(" · ");
  const profileChanges = (
    <Stack divider={<Divider flexItem />}>
      {change.changes.map((profileChange, index) => (
        <Box
          key={`${profileChange.type}-${profileChange.profile.manufacturer.dir_name}-${profileChange.profile.id}-${index}`}
        >
          <ProfileChange change={profileChange} currentProfiles={currentProfiles} />
        </Box>
      ))}
    </Stack>
  );

  return (
    <Box
      component="article"
      sx={{ px: { xs: 1.5, sm: 2 }, py: 1.25, overflowWrap: "anywhere" }}
      data-testid="whats-new-pull-request"
    >
      {isBatch ? (
        <Box component="details" sx={{ mb: 1 }}>
          <Box
            component="summary"
            sx={{
              cursor: "pointer",
              py: 1.25,
              minHeight: 44,
              fontWeight: 700,
              overflowWrap: "anywhere",
              "&:focus-visible": {
                outline: "2px solid",
                outlineColor: "primary.main",
                outlineOffset: 2,
              },
            }}
          >
            {batchSummary}
          </Box>
          {profileChanges}
        </Box>
      ) : (
        profileChanges
      )}
      <Typography
        component="div"
        variant="body2"
        color="text.secondary"
        sx={{
          display: "flex",
          flexWrap: "wrap",
          columnGap: 1.5,
          rowGap: 0.5,
          pl: isBatch ? 0 : 4.25,
          mt: 0.5,
        }}
      >
        <span>
          Contributed by <ContributorLinks change={change} />
        </span>
        {pullRequestUrl ? (
          <Link
            href={pullRequestUrl}
            target="_blank"
            rel="noopener noreferrer"
            underline="hover"
            sx={{ textWrap: "balance" }}
          >
            Pull request #{change.source.pull_request_number}
            <OpenInNewIcon sx={{ ml: 0.4, fontSize: "inherit", verticalAlign: "text-bottom" }} />
          </Link>
        ) : (
          <span>Pull request #{change.source.pull_request_number}</span>
        )}
      </Typography>
    </Box>
  );
};

export const WhatsNew = ({ initialPage }: WhatsNewProps) => {
  const { powerProfilesBySlugKey } = useLibrary();
  const { searchParams, updateSearchParams } = useUrlSearchParams();
  const [pages, setPages] = useState([initialPage]);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const changeTypeFilter = parseChangeTypeFilter(searchParams.get("type"));
  const changes = useMemo(() => visibleChanges(pages, changeTypeFilter), [pages, changeTypeFilter]);
  const groups = useMemo(() => groupByDay(changes), [changes]);
  const nextCursor = pages.at(-1)?.next_cursor;

  const loadMore = async () => {
    if (!nextCursor || isLoadingMore) return;
    setIsLoadingMore(true);
    setLoadError(false);
    try {
      const page = await fetchLibraryChanges({ cursor: nextCursor });
      setPages((current) => [...current, page]);
    } catch {
      setLoadError(true);
    } finally {
      setIsLoadingMore(false);
    }
  };

  return (
    <Box sx={{ containerType: "inline-size" }}>
      <PageBreadcrumbs items={[{ label: "Home", to: "/" }, { label: "What's new" }]} />
      <DirectoryHeader
        title="What's new"
        summary="Browse new profiles and updated measurements. Follow the pull request link for details."
      />
      <ToggleButtonGroup
        value={changeTypeFilter}
        exclusive
        color="primary"
        size="small"
        aria-label="Filter changes"
        onChange={(_event, next: ChangeTypeFilter | null) => {
          if (next) updateSearchParams({ type: next === "all" ? null : next });
        }}
        sx={{
          mb: 2.5,
          maxWidth: "100%",
          "@container (max-width: 16rem)": {
            display: "flex",
            flexDirection: "column",
            "& button.MuiToggleButton-root": {
              m: 0,
              border: 1,
              borderRadius: 1,
              borderColor: "divider",
            },
            gap: 0.5,
          },
          "& button": {
            px: { xs: 0.75, sm: 2 },
            py: 1,
            lineHeight: 1.35,
            fontWeight: 600,
            minHeight: 40,
            "&:focus-visible": {
              outline: "2px solid",
              outlineColor: "primary.main",
              outlineOffset: -3,
            },
          },
        }}
      >
        {CHANGE_TYPE_FILTERS.map((filter) => (
          <ToggleButton key={filter.value} value={filter.value}>
            {filter.label}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>

      {groups.length === 0 && (
        <Typography color="text.secondary">
          {changeTypeFilter === "all"
            ? "No recent profile changes are available."
            : changeTypeFilter === "profile_added"
              ? "No recently added profiles are available."
              : "No recently updated measurements are available."}
        </Typography>
      )}

      {groups.map(([day, dayChanges]) => (
        <Paper
          key={day}
          variant="outlined"
          sx={{ mb: 2.5, overflow: "hidden", borderRadius: 2 }}
          data-testid="whats-new-day"
        >
          <Typography
            variant="subtitle2"
            component="h2"
            sx={{
              bgcolor: "action.hover",
              fontWeight: 700,
              borderBottom: 1,
              borderColor: "divider",
              px: 2,
              py: 1,
            }}
          >
            {day}
          </Typography>
          <Stack divider={<Divider flexItem />}>
            {dayChanges.map((change) => (
              <PullRequestChange
                key={`${change.id}-${changeTypeFilter}`}
                change={change}
                currentProfiles={powerProfilesBySlugKey}
              />
            ))}
          </Stack>
        </Paper>
      ))}

      {loadError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          Older changes could not be loaded. Please try again.
        </Alert>
      )}
      {nextCursor && (
        <Button
          variant="outlined"
          onClick={() => void loadMore()}
          disabled={isLoadingMore}
          startIcon={isLoadingMore ? <CircularProgress size={16} /> : undefined}
        >
          {isLoadingMore ? "Loading…" : "Load older changes"}
        </Button>
      )}
    </Box>
  );
};
