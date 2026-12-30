import { useLoaderData, type MetaFunction } from "react-router";

import { Manufacturers } from "../components/manufacturer/Manufacturers";
import { prerenderedOrLiveClientLoader, revalidateCollection } from "../loaders/clientLoader";
import { browseLibraryQuery } from "../queries/library.query";
import { queryClient } from "../queryClient";
import { createPageMeta } from "../seo/meta";

const loadManufacturers = async () => {
  const { manufacturers } = await queryClient.ensureQueryData(browseLibraryQuery());
  return manufacturers.map(({ dir_name, full_name, aliases, models }) => ({
    manufacturer: { dirName: dir_name, fullName: full_name, aliases: aliases ?? [] },
    profileCount: models.length,
    deviceTypes: [...new Set(models.map((model) => model.device_type))].sort((a, b) =>
      a.localeCompare(b),
    ),
  }));
};
export const loader = loadManufacturers;
export const clientLoader = prerenderedOrLiveClientLoader(loadManufacturers);
export const shouldRevalidate = revalidateCollection;

export const meta: MetaFunction = () =>
  createPageMeta({
    path: "/manufacturers",
    title: "Manufacturers",
    description: "Browse Powercalc device profiles grouped by manufacturer.",
  });

const ManufacturerDirectoryRoute = () => {
  return <Manufacturers summaries={useLoaderData<typeof loader>()} />;
};
export default ManufacturerDirectoryRoute;
