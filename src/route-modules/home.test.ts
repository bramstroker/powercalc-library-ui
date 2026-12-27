import { describe, expect, it, vi } from "vitest";

import { API_ENDPOINTS } from "../config/api";
import { SITE_NAME, SITE_URL } from "../config/site";
import {
  DATA_CATALOG_ID,
  DATASET_LICENSE_URL,
  LIBRARY_DATASET_ID,
  POWERCALC_PUBLISHER,
} from "../seo/dataset";

import { libraryDatasetStructuredData, meta } from "./home";

vi.mock("../components/library/LibraryGrid", () => ({ LibraryGrid: () => null }));

const metadataFor = (search: string) =>
  meta({ location: { search } } as Parameters<typeof meta>[0]);

describe("home metadata", () => {
  it("uses the query in the tab title and the canonical title for sharing", () => {
    const metadata = metadataFor("?q=Hue%20bulb");

    expect(metadata).toContainEqual({ title: `Hue bulb · ${SITE_NAME}` });
    const content = "Powercalc device profiles for Home Assistant";
    expect(metadataFor("")).toContainEqual({ title: content });
    expect(metadata).toContainEqual({ property: "og:title", content });
    expect(metadata).toContainEqual({ name: "twitter:title", content });
  });

  it("keeps filtered searches canonical to the library root", () => {
    const metadata = metadataFor("?q=Hue&manufacturer=Signify");

    expect(metadata).toContainEqual({ tagName: "link", rel: "canonical", href: `${SITE_URL}/` });
  });

  it("describes the library as a downloadable dataset in a data catalog", () => {
    const [catalog, dataset] = libraryDatasetStructuredData();

    expect(catalog).toMatchObject({
      "@type": "DataCatalog",
      "@id": DATA_CATALOG_ID,
      license: DATASET_LICENSE_URL,
      isAccessibleForFree: true,
      dataset: { "@id": LIBRARY_DATASET_ID },
    });
    expect(dataset).toMatchObject({
      "@type": "Dataset",
      "@id": LIBRARY_DATASET_ID,
      creator: POWERCALC_PUBLISHER,
      publisher: POWERCALC_PUBLISHER,
      license: DATASET_LICENSE_URL,
      isAccessibleForFree: true,
      includedInDataCatalog: { "@id": DATA_CATALOG_ID },
      distribution: {
        "@type": "DataDownload",
        encodingFormat: "application/json",
        contentUrl: API_ENDPOINTS.LIBRARY,
      },
    });
    expect(String(dataset.description).length).toBeGreaterThanOrEqual(50);
  });
});
