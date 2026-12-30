import { useLoaderData, type LoaderFunctionArgs, type MetaFunction } from "react-router";

import type { Summary } from "../api/analytics.api";
import { deviceJsonUrl, profileJsonUrl } from "../api/profileDetails.api";
import { Profile } from "../components/profile/Profile";
import type { ProfilePower } from "../components/profile/profilePower";
import { PageBreadcrumbs } from "../components/shared/PageBreadcrumbs";
import { SITE_URL } from "../config/site";
import { prerenderedOrLiveClientLoader, revalidateCollection } from "../loaders/clientLoader";
import { powerProfileLoader } from "../loaders/powerProfileLoader";
import { prerenderPower } from "../loaders/profilePower.server";
import { dailySummaryQuery } from "../queries/analytics.query";
import { queryClient } from "../queryClient";
import { breadcrumbStructuredData } from "../seo/breadcrumbs";
import {
  DATA_CATALOG_ID,
  DATASET_CREDIT,
  DATASET_LICENSE_URL,
  LIBRARY_DATASET_ID,
  POWERCALC_PUBLISHER,
} from "../seo/dataset";
import { profileMeasurements } from "../seo/measurements";
import { createPageMeta, type StructuredData } from "../seo/meta";
import { StructuredData as StructuredDataScript } from "../seo/StructuredData";
import type { PowerProfile } from "../types/PowerProfile";
import { hasSwitchStates, isPlug, type DeviceLink } from "../utils/energy";
import { profilePowerSummary } from "../utils/profilePowerSummary";
import { humanizeIdentifier, profileHeading, profilePageTitle } from "../utils/profilePresentation";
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
  powerData?: ProfilePower;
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
export const loader = async (args: LoaderFunctionArgs): Promise<ProfileLoaderData> => {
  const data = await loadProfile(args);
  return { ...data, powerData: await prerenderPower(data.profile) };
};
export const shouldRevalidate = revalidateCollection;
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

export const profileStructuredData = (
  profile: PowerProfile,
  resources: ResourceLink[] = [],
): StructuredData[] => {
  const { fullName: manufacturerName, dirName } = profile.manufacturer;
  const canonicalPath = profilePath(dirName, profile.modelId);
  const profileUrl = `${SITE_URL}${canonicalPath}`;
  const title = `${manufacturerName} ${profile.modelId}`;
  const description = pageDescription(profile);
  const measurementDate = isoDate(profile.measurementUpdatedAt);
  const barcodes = new Set(profile.gtin);
  const aliases = new Set([
    profileHeading(profile).product,
    ...(profile.aliases ?? []),
    ...(profile.legacyIds ?? []),
  ]);
  aliases.delete(profile.modelId);
  const deviceName = `${manufacturerName} ${profile.name || profile.modelId}`;
  aliases.delete(deviceName);
  for (const code of barcodes) aliases.delete(code);

  // Device pages describe the hardware. Only the GitHub source and linked profiles supply data.
  const references = resources.filter((resource) => resource.name !== "GitHub");
  const sources = resources
    .filter((resource) => resource.name === "GitHub")
    .map(({ href }) => href);
  if (profile.linkedProfile) {
    const [brand, ...model] = profile.linkedProfile.split("/");
    if (brand && model.length) sources.push(SITE_URL + profilePath(brand, model.join("/")));
  }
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
      creditText: DATASET_CREDIT,
      isAccessibleForFree: true,
      publisher: POWERCALC_PUBLISHER,
      isBasedOn: sources.length ? sources : undefined,
      hasPart: measurementDate
        ? { "@type": "CreativeWork", name: "Power measurements", dateModified: measurementDate }
        : undefined,
      measurementTechnique: [
        profile.measureMethod,
        profile.measureDevice && `Power meter: ${profile.measureDevice}`,
      ].filter(Boolean),
      keywords: ["Powercalc", profile.deviceType, profile.calculationStrategy, manufacturerName],
      creator: creators.length > 0 ? creators : POWERCALC_PUBLISHER,
      about: {
        // This describes what was measured, not a purchasable product. Using `Product` here makes
        // Google treat the nested entity as a product snippet and require offers or reviews that
        // the measurement library neither has nor should invent.
        "@type": "Thing",
        name: deviceName,
        alternateName: aliases.size ? [...aliases] : undefined,
        identifier: barcodes.size
          ? [
              profile.modelId,
              ...[...barcodes].map((value) => ({
                "@type": "PropertyValue",
                propertyID: "GTIN",
                value,
              })),
            ]
          : profile.modelId,
        additionalType: humanizeIdentifier(profile.deviceType),
        subjectOf: references.length
          ? references.map(({ name, href }) => ({ "@type": "WebPage", name, url: href }))
          : undefined,
      },
      variableMeasured: profileMeasurements(profile),
      includedInDataCatalog: DATA_CATALOG_ID,
      isPartOf: LIBRARY_DATASET_ID,
      distribution: [
        {
          "@type": "DataDownload",
          name: `${title} raw profile JSON`,
          encodingFormat: "application/json",
          contentUrl: profileJsonUrl(profile),
        },
        {
          "@type": "DataDownload",
          name: `${title} device details and power values`,
          encodingFormat: "application/json",
          contentUrl: deviceJsonUrl(profile),
        },
      ],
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

  const { profile } = loaderData;
  return [
    ...createPageMeta({
      path: profilePath(profile.manufacturer.dirName, profile.modelId),
      title: profilePageTitle(profile),
      titleSuffix: "Powercalc",
      description: pageDescription(profile),
      socialImage: {
        url: `${SITE_URL}${profileSocialImagePath(profile.manufacturer.dirName, profile.modelId)}`,
        alt: socialImageAlt(profile),
      },
    }),
    {
      tagName: "link",
      rel: "alternate",
      type: "application/json",
      title: "Device API (JSON)",
      href: deviceJsonUrl(profile),
    },
  ];
};

const ProfileRoute = () => {
  const { profile, summary, related, resources, powerData } = useLoaderData<typeof loader>();

  const deviceApi = {
    name: "Device API (JSON)",
    description: `Device details and power values for ${profile.modelId}`,
    href: deviceJsonUrl(profile),
  };

  return (
    <>
      <StructuredDataScript graph={profileStructuredData(profile, resources)} />
      <PageBreadcrumbs items={profileBreadcrumbs(profile)} includeStructuredData={false} />
      <Profile
        profile={profile}
        summary={summary}
        powerData={powerData}
        related={related}
        resources={[...resources, deviceApi]}
      />
    </>
  );
};

export default ProfileRoute;
