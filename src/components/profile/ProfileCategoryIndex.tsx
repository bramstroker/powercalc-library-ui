import CategoryIcon from "@mui/icons-material/Category";
import Avatar from "@mui/material/Avatar";
import Grid from "@mui/material/Grid";

import type { ProfileCategoryConfig } from "../../config/profileCategories";
import { SITE_URL } from "../../config/site";
import { useLibrary } from "../../context/LibraryContext";
import { useUrlSearchParams } from "../../hooks/useUrlSearchParams";
import { breadcrumbStructuredData } from "../../seo/breadcrumbs";
import { MAX_ITEM_LIST_ENTRIES, type StructuredData as StructuredDataNode } from "../../seo/meta";
import { StructuredData } from "../../seo/StructuredData";
import { plural } from "../../utils/plural";
import { compactSearchText } from "../../utils/searchText";
import { DirectoryCard } from "../shared/directory/DirectoryCard";
import { DirectoryEmpty } from "../shared/directory/DirectoryEmpty";
import { DirectoryHeader } from "../shared/directory/DirectoryHeader";
import { DirectoryToolbar, directorySortOptions } from "../shared/directory/DirectoryToolbar";
import { PageBreadcrumbs } from "../shared/PageBreadcrumbs";
import { PendingResults } from "../shared/PendingResults";

import { getDeviceTypeIcon } from "./DeviceTypeIcon";

type CategorySummary = { value: string; label: string; profileCount: number; path: string };

export const ProfileCategoryIndex = ({ config }: { config: ProfileCategoryConfig }) => {
  const { powerProfiles } = useLibrary();
  const counts = new Map<string, number>();

  for (const profile of powerProfiles) {
    for (const value of config.values(profile)) {
      counts.set(value, (counts.get(value) ?? 0) + 1);
    }
  }

  const categories: CategorySummary[] = [...counts.entries()]
    .map(([value, profileCount]) => ({
      value,
      label: config.label(value),
      profileCount,
      path: config.path(value),
    }))
    .sort((a, b) => b.profileCount - a.profileCount || a.label.localeCompare(b.label));

  const { searchParams, updateSearchParams } = useUrlSearchParams();
  const search = searchParams.get("q") ?? "";
  const term = compactSearchText(search);
  const sort = searchParams.get("sort") === "name" ? "name" : "profiles";
  const visible = categories.filter((category) => compactSearchText(category.label).includes(term));
  if (sort === "name") visible.sort((a, b) => a.label.localeCompare(b.label));

  const graph: StructuredDataNode[] = [
    breadcrumbStructuredData([{ label: "Home", to: "/" }, { label: config.breadcrumbLabel }]),
    {
      "@type": "CollectionPage",
      name: config.indexTitle,
      description: config.indexDescription,
      url: `${SITE_URL}${config.indexPath}`,
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: categories.length,
        itemListElement: categories.slice(0, MAX_ITEM_LIST_ENTRIES).map((category, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: category.label,
          url: `${SITE_URL}${category.path}`,
        })),
      },
    },
  ];

  return (
    <>
      <StructuredData graph={graph} />
      <PageBreadcrumbs
        items={[{ label: "Home", to: "/" }, { label: config.breadcrumbLabel }]}
        includeStructuredData={false}
      />

      <DirectoryHeader
        title={config.indexTitle}
        summary={`${plural(categories.length, "device type")}, ${plural(powerProfiles.length, "profile")}`}
      />
      <DirectoryToolbar
        searchLabel="Search device types"
        search={search}
        onSearch={(value) => updateSearchParams({ q: value || null })}
        sort={sort}
        options={directorySortOptions}
        onSort={(value) => updateSearchParams({ sort: value === "profiles" ? null : value })}
        status={term ? plural(visible.length, "matching device type") : null}
      />
      <PendingResults filters="q sort" />
      {!visible.length ? (
        <DirectoryEmpty
          title="No device types found"
          description={`No device types match "${search}"`}
          onReset={() => updateSearchParams({ q: null })}
        />
      ) : (
        <Grid container spacing={2} data-testid="profile-category-list">
          {visible.map((category) => {
            const Icon = getDeviceTypeIcon(category.value) ?? CategoryIcon;
            return (
              <Grid key={category.value} size={{ xs: 12, sm: 6, md: 4 }}>
                <DirectoryCard
                  to={category.path}
                  title={category.label}
                  subtitle={plural(category.profileCount, "profile")}
                  icon={
                    <Avatar
                      variant="rounded"
                      sx={{ width: 44, height: 44, bgcolor: "action.hover", color: "primary.main" }}
                    >
                      <Icon aria-hidden="true" />
                    </Avatar>
                  }
                />
              </Grid>
            );
          })}
        </Grid>
      )}
    </>
  );
};
