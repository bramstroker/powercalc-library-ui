import { Link } from "@mui/material";
import type { ReactNode } from "react";

import { type studies, studyDate } from "../../config/research.mjs";
import { SITE_URL } from "../../config/site";
import { breadcrumbStructuredData } from "../../seo/breadcrumbs";
import {
  DATASET_CREDIT,
  DATASET_LICENSE_URL,
  DATASET_TERMS_PATH,
  LIBRARY_DATASET_ID,
  POWERCALC_PUBLISHER,
} from "../../seo/dataset";
import { StructuredData } from "../../seo/StructuredData";
import { PageBreadcrumbs } from "../shared/PageBreadcrumbs";

import styles from "./ResearchArticle.css?inline";

type Study = (typeof studies)[keyof typeof studies];

type Props = {
  study: Study;
  dataset: {
    name: string;
    description: string;
    isBasedOn?: string;
    datePublished?: string;
    powerColumns: Record<string, string>;
  };
  intro: ReactNode;
  children: ReactNode;
};

export const ResearchArticle = ({ study, dataset, intro, children }: Props) => {
  const { title, path, published, modified, file, label, description } = study;
  const { powerColumns, ...metadata } = dataset;
  const url = SITE_URL + path;
  const download = "/datasets/" + file;
  const breadcrumbs = [
    { label: "Home", to: "/" },
    { label: "Research", to: "/research" },
    { label },
  ];
  return (
    <>
      <style>{styles}</style>
      <StructuredData
        graph={[
          breadcrumbStructuredData(breadcrumbs),
          {
            "@type": "Article",
            "@id": url + "#article",
            headline: title,
            url,
            inLanguage: "en",
            publisher: POWERCALC_PUBLISHER,
            isPartOf: { "@type": "CollectionPage", "@id": SITE_URL + "/research" },
            description,
            datePublished: published,
            dateModified: modified,
            author: POWERCALC_PUBLISHER,
            mainEntityOfPage: url,
            about: { "@id": url + "#data" },
          },
          {
            "@type": "Dataset",
            "@id": url + "#data",
            datePublished: published,
            isBasedOn: LIBRARY_DATASET_ID,
            ...metadata,
            variableMeasured: [
              ...Object.entries(powerColumns).map(([propertyID, name]) => ({
                "@type": "PropertyValue",
                propertyID,
                name,
                unitCode: "WTT",
                unitText: "W",
              })),
              {
                "@type": "PropertyValue",
                propertyID: "voltage_v",
                name: "Nominal mains voltage",
                unitCode: "VLT",
                unitText: "V",
              },
            ],
            publisher: POWERCALC_PUBLISHER,
            mainEntityOfPage: url,
            subjectOf: { "@id": url + "#article" },
            creator: POWERCALC_PUBLISHER,
            license: DATASET_LICENSE_URL,
            creditText: DATASET_CREDIT,
            isAccessibleForFree: true,
            url,
            distribution: {
              "@type": "DataDownload",
              name: file,
              encodingFormat: "text/csv",
              contentUrl: SITE_URL + download,
            },
          },
        ]}
      />
      <PageBreadcrumbs items={breadcrumbs} includeStructuredData={false} />
      <article className="research-article">
        <header>
          <div className="study-kicker">
            Powercalc research · <time dateTime={published}>{studyDate(published)}</time>
          </div>
          <h1>{title}</h1>
          <p>{intro}</p>
          <Link href={download} download={file}>
            Download the data (CSV) ↓
          </Link>
          {" · "}
          <Link href={DATASET_TERMS_PATH}>CSV license and attribution (CC BY 4.0)</Link>
        </header>
        <section>{children}</section>
      </article>
    </>
  );
};
