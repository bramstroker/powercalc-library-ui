import { useLoaderData, type LoaderFunctionArgs, type MetaFunction } from "react-router";

import { WhatsNew } from "../components/library/changes/WhatsNew";
import { loadChanges } from "../loaders/changes";
import { prerenderedOrLiveClientLoader, revalidateCollection } from "../loaders/clientLoader";
import { createPageMeta } from "../seo/meta";

const loadWhatsNew = async ({ request }: Pick<LoaderFunctionArgs, "request">) => {
  return loadChanges({ signal: request.signal });
};

export const shouldRevalidate = revalidateCollection;
export const loader = loadWhatsNew;
export const clientLoader = prerenderedOrLiveClientLoader(loadWhatsNew);

export const meta: MetaFunction = () =>
  createPageMeta({
    path: "/whats-new",
    title: "What's new",
    description:
      "Follow newly added Powercalc profiles and meaningful measurement updates from merged contributions.",
  });

const WhatsNewRoute = () => {
  const page = useLoaderData<typeof loader>();
  return <WhatsNew initialPage={page} />;
};

export default WhatsNewRoute;
