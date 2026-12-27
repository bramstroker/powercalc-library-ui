import type { LinksFunction, MetaFunction } from "react-router";

import { LibraryGrid } from "../components/library/LibraryGrid";
import { libraryPreloadLinks } from "../seo/apiLinks";
import { libraryDatasetStructuredData } from "../seo/dataset";
import { createPageMeta } from "../seo/meta";
import { StructuredData } from "../seo/StructuredData";
import { SEARCH_PARAM } from "../types/LibraryFilters";

export { libraryDatasetStructuredData };

export const links: LinksFunction = () => libraryPreloadLinks;

const HOME_TITLE = "Powercalc device profiles for Home Assistant";

// Keep the query in the browser tab. Social metadata describes the canonical page and must
// match its prerendered tags, otherwise React appends a second set on direct search links.
export const meta: MetaFunction = ({ location }) => {
  const search = new URLSearchParams(location.search).get(SEARCH_PARAM)?.trim();
  return search
    ? createPageMeta({ path: "/", title: search, socialTitle: HOME_TITLE })
    : createPageMeta({ path: "/", title: HOME_TITLE, titleSuffix: "" });
};

const HomeRoute = () => (
  <>
    <StructuredData graph={libraryDatasetStructuredData()} />
    <LibraryGrid />
  </>
);

export default HomeRoute;
