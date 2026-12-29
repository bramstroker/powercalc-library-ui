import { useLoaderData, type LoaderFunctionArgs, type MetaFunction } from "react-router";

import type { Summary } from "../api/analytics.api";
import { profileJsonUrl } from "../api/profileDetails.api";
import { Profile } from "../components/profile/Profile";
import { PageBreadcrumbs } from "../components/shared/PageBreadcrumbs";
import { SITE_URL } from "../config/site";
import { prerenderedOrLiveClientLoader } from "../loaders/clientLoader";
import { powerProfileLoader } from "../loaders/powerProfileLoader";
import { dailySummaryQuery } from "../queries/analytics.query";
import { queryClient } from "../queryClient";
import { breadcrumbStructuredData } from "../seo/breadcrumbs";
import {
  DATA_CATALOG_ID,
  DATASET_LICENSE_URL,
  LIBRARY_DATASET_ID,
  POWERCALC_PUBLISHER,
} from "../seo/dataset";
import { createPageMeta, type StructuredData } from "../seo/meta";
import { StructuredData as StructuredDataScript } from "../seo/StructuredData";
import type { PowerProfile } from "../types/PowerProfile";
import { hasSwitchStates, isPlug, type DeviceLink } from "../utils/energy";
import { profilePowerSummary } from "../utils/profilePowerSummary";
import { humanizeIdentifier, profilePageTitle } from "../utils/profilePresentation";
import { profileResources, type ResourceLink } from "../utils/profileResources";
import {
  authorPath,
  manufacturerPath,
  profilePath,
  profileSocialImagePath,
} from "../utils/urlSlugs.mjs";

export type ProfileLoaderData = {
  profile: PowerProfile;
  summary: Summary;
  related: DeviceLink[];
  resources: ResourceLink[];
};

const loadProfile = async (args: LoaderFunctionArgs): Promise<ProfileLoaderData> => {
  const { profile, related } = await powerProfileLoader(args);
  const [summary, resources] = await Promise.all([
    queryClient.ensureQueryData(dailySummaryQuery()),
    profileResources(profile),
  ]);

  return { profile, summary, related, resources };
};

// React Router strips the server-only `loader` export from the browser bundle. Keep the shared
// implementation separately addressable so `clientLoader` never points at that removed binding.
export const loader = loadProfile;
export const clientLoader = prerenderedOrLiveClientLoader(loadProfile);

// Loader data reaches this module as live `Date` objects during prerendering and as revived values
// after a client navigation, so normalise both before serialising.
const isoDate = (value: unknown) => {
  if (value == null) return undefined;
  const date = value instanceof Date ? value : new Date(String(value));
  return Number.isNaN(date.valueOf()) ? undefined : date.toISOString();
};

const pageDescription = profilePowerSummary;

const socialImageAlt = (profile: PowerProfile) => {
  const figures = [
    profile.standbyPower != null ? `${profile.standbyPower} W standby` : null,
    hasSwitchStates(profile)
      ? `${profile.standbyPowerOn} W with switch on`
      : profile.maxPower != null && !isPlug(profile)
        ? `${profile.maxPower} W maximum`
        : null,
  ].filter(Boolean);

  return [
    `${profile.manufacturer.fullName} ${profile.name} (${profile.modelId}) power profile`,
    humanizeIdentifier(profile.deviceType),
    figures.length > 0 ? figures.join(" and ") : null,
  ]
    .filter(Boolean)
    .join(" · ");
};

const profileBreadcrumbs = ({ manufacturer, modelId }: PowerProfile) => [
  { label: "Home", to: "/" },
  { label: "Manufacturers", to: "/manufacturers" },
  { label: manufacturer.fullName, to: manufacturerPath(manufacturer.dirName) },
  { label: modelId },
];

export const profileStructuredData = (profile: PowerProfile): StructuredData[] => {
  const { fullName: manufacturerName, dirName } = profile.manufacturer;
  const canonicalPath = profilePath(dirName, profile.modelId);
  const profileUrl = `${SITE_URL}${canonicalPath}`;
  const title = `${manufacturerName} ${profile.modelId}`;
  const description = pageDescription(profile);
  const modes = profile.powerModes;
  const modeReadings = Object.entries(modes?.states ?? {}).map(([name, value]) => ({
    "@type": "PropertyValue",
    name: modes?.spotlight ? name + " with spotlight off" : name,
    value,
    unitText: "W",
  }));
  const spotlightReadings = Object.entries(modes?.spotlight ?? {}).flatMap(([name, levels]) =>
    levels.map((value, i) => ({
      "@type": "PropertyValue",
      name: `${name} · spotlight level ${i + 1} (total power)`,
      value,
      unitText: "W",
    })),
  );
  const creators = profile.authors.map((author) => ({
    "@type": "Person",
    name: author.name,
    url: `${SITE_URL}${authorPath(author.githubUsername)}`,
    sameAs: `https://github.com/${encodeURIComponent(author.githubUsername)}`,
  }));

  return [
    breadcrumbStructuredData(profileBreadcrumbs(profile)),
    {
      "@type": "Dataset",
      "@id": `${profileUrl}#profile`,
      name: `${title} power profile`,
      description,
      url: profileUrl,
      identifier: [profileUrl, `${dirName}/${profile.modelId}`],
      dateCreated: isoDate(profile.createdAt),
      dateModified: isoDate(profile.updatedAt),
      license: DATASET_LICENSE_URL,
      isAccessibleForFree: true,
      publisher: POWERCALC_PUBLISHER,
      measurementTechnique: [profile.calculationStrategy, profile.measureMethod].filter(Boolean),
      keywords: ["Powercalc", profile.deviceType, profile.calculationStrategy, manufacturerName],
      creator: creators.length > 0 ? creators : POWERCALC_PUBLISHER,
      about: {
        // This describes what was measured, not a purchasable product. Using `Product` here makes
        // Google treat the nested entity as a product snippet and require offers or reviews that
        // the measurement library neither has nor should invent.
        "@type": "Thing",
        name: `${manufacturerName} ${profile.name || profile.modelId}`,
        identifier: profile.modelId,
        additionalType: humanizeIdentifier(profile.deviceType),
      },
      variableMeasured: [
        ...modeReadings,
        ...spotlightReadings,
        profile.standbyPower == null
          ? null
          : {
              "@type": "PropertyValue",
              name: "Standby power",
              value: profile.standbyPower,
              unitText: "W",
            },
        hasSwitchStates(profile)
          ? {
              "@type": "PropertyValue",
              name: "Own power with switch on",
              value: profile.standbyPowerOn,
              unitText: "W",
            }
          : profile.maxPower == null || isPlug(profile)
            ? null
            : {
                "@type": "PropertyValue",
                name: "Maximum power",
                value: profile.maxPower,
                unitText: "W",
              },
      ].filter(Boolean),
      includedInDataCatalog: DATA_CATALOG_ID,
      isPartOf: LIBRARY_DATASET_ID,
      distribution: {
        "@type": "DataDownload",
        name: `${title} raw profile JSON`,
        encodingFormat: "application/json",
        contentUrl: profileJsonUrl(profile),
      },
    },
  ];
};

export const meta: MetaFunction<typeof loader> = ({ loaderData, location, error }) => {
  if (error || !loaderData) {
    return createPageMeta({
      path: location.pathname,
      title: "Profile not found",
      description: "This device profile does not exist in the current Powercalc library.",
      noIndex: true,
    });
  }

  return createPageMeta({
    path: profilePath(loaderData.profile.manufacturer.dirName, loaderData.profile.modelId),
    title: profilePageTitle(loaderData.profile),
    titleSuffix: "Powercalc",
    description: pageDescription(loaderData.profile),
    socialImage: {
      url: `${SITE_URL}${profileSocialImagePath(
        loaderData.profile.manufacturer.dirName,
        loaderData.profile.modelId,
      )}`,
      alt: socialImageAlt(loaderData.profile),
    },
  });
};

const ProfileRoute = () => {
  const { profile, summary, related, resources } = useLoaderData<typeof loader>();

  return (
    <>
      <StructuredDataScript graph={profileStructuredData(profile)} />
      <PageBreadcrumbs items={profileBreadcrumbs(profile)} includeStructuredData={false} />
      <Profile profile={profile} summary={summary} related={related} resources={resources} />
    </>
  );
};

export default ProfileRoute;
