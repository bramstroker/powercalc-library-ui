import {
  SUPPORTED_LIBRARY_CHANGE_TYPES,
  type LibraryChange,
  type LibraryChangesPage,
  type LibraryProfileChange,
  type SupportedLibraryChangeType,
} from "../api/library.api";

export type VisibleProfileChange = LibraryProfileChange & { type: SupportedLibraryChangeType };
export type VisibleLibraryChange = Omit<LibraryChange, "changes"> & {
  changes: VisibleProfileChange[];
};
export type ChangeTypeFilter = "all" | SupportedLibraryChangeType;

const isSupportedChange = (change: LibraryProfileChange): change is VisibleProfileChange =>
  SUPPORTED_LIBRARY_CHANGE_TYPES.includes(change.type as SupportedLibraryChangeType);

export const visibleChanges = (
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
