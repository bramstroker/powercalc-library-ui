import { fetchLibraryChanges, type LibraryChangesPage } from "../api/library.api";
import { browseLibraryQuery, buildLibraryData, type LibraryData } from "../queries/library.query";
import { queryClient } from "../queryClient";
import { slugifyPathSegment } from "../utils/urlSlugs.mjs";

// Resolve historical model IDs once, then carry just the linked profiles in the
// changes page. An older batch requested by the visitor uses the same lookup.
export const resolveChanges = (
  page: LibraryChangesPage,
  profiles: LibraryData["powerProfilesBySlugKey"],
): LibraryChangesPage => ({
  ...page,
  items: page.items.map((item) => ({
    ...item,
    changes: item.changes.map((change) => {
      const { manufacturer, id } = change.profile;
      const current = profiles.get(
        `${slugifyPathSegment(manufacturer.dir_name)}/${slugifyPathSegment(id)}`,
      );
      if (!current) return change;
      return {
        ...change,
        profile: {
          manufacturer: {
            dir_name: current.manufacturer.dirName,
            full_name: current.manufacturer.fullName,
          },
          id: current.modelId,
          name: current.name,
          device_type: current.deviceType,
        },
      };
    }),
  })),
});

export const loadChanges = async (options: Parameters<typeof fetchLibraryChanges>[0]) => {
  const [page, library] = await Promise.all([
    fetchLibraryChanges(options),
    queryClient.ensureQueryData(browseLibraryQuery()),
  ]);
  return resolveChanges(page, buildLibraryData(library).powerProfilesBySlugKey);
};
