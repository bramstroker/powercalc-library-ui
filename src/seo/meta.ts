import type { MetaDescriptor } from "react-router";

import { SITE_NAME, SITE_URL, SOCIAL_IMAGE_URL } from "../config/site";

export const DEFAULT_DESCRIPTION =
  "Browse the Powercalc device library: power measurement profiles for smart lights, plugs, " +
  "speakers and other devices, contributed by the Home Assistant community.";

export type StructuredData = Record<string, unknown>;

/**
 * Search engines only read the first stretch of a very long `ItemList`, while every extra entry is
 * paid for twice: once in the prerendered document and once in the route's `.data` payload.
 */
export const MAX_ITEM_LIST_ENTRIES = 100;

type PageMetaOptions = {
  title?: string;
  titleSuffix?: string;
  socialTitle?: string;
  description?: string;
  path: string;
  noIndex?: boolean;
  socialImage?: {
    url: string;
    alt: string;
  };
};

export const createPageMeta = ({
  title,
  titleSuffix = SITE_NAME,
  socialTitle,
  description = DEFAULT_DESCRIPTION,
  path,
  noIndex = false,
  socialImage = {
    url: SOCIAL_IMAGE_URL,
    alt: "Powercalc profile library",
  },
}: PageMetaOptions): MetaDescriptor[] => {
  const fullTitle = [title, titleSuffix].filter(Boolean).join(" · ");
  const canonicalPath = path.replace(/\/+$/, "") || "/";
  const canonicalUrl = `${SITE_URL}${canonicalPath}`;

  return [
    { title: fullTitle },
    { name: "description", content: description },
    { property: "og:title", content: socialTitle ?? fullTitle },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { property: "og:url", content: canonicalUrl },
    { property: "og:site_name", content: SITE_NAME },
    { property: "og:image", content: socialImage.url },
    { property: "og:image:type", content: "image/png" },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    { property: "og:image:alt", content: socialImage.alt },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: socialTitle ?? fullTitle },
    { name: "twitter:description", content: description },
    { name: "twitter:image", content: socialImage.url },
    { name: "twitter:image:alt", content: socialImage.alt },
    { tagName: "link", rel: "canonical", href: canonicalUrl },
    ...(noIndex ? [{ name: "robots", content: "noindex, follow" } as MetaDescriptor] : []),
  ];
};
