import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { expect, it } from "vitest";

import { studies } from "../config/research.mjs";
import { SITE_URL } from "../config/site";

import BulbStudy from "./bulb-study";
import PlugStudy from "./plug-study";
import RatingStudy from "./rating-study";
import SpeakerStudy from "./speaker-study";

const datasets = import.meta.glob("../../datasets/*.csv", {
  query: "?raw",
  import: "default",
  eager: true,
});

it.each([
  [studies.bulbs, BulbStudy],
  [studies.plugs, PlugStudy],
  [studies.speakers, SpeakerStudy],
  [studies.ratings, RatingStudy],
] as const)("publishes crawlable data for $0.title without JavaScript", (study, Page) => {
  const element = document.createElement("div");
  element.innerHTML = renderToStaticMarkup(
    <MemoryRouter>
      <Page />
    </MemoryRouter>,
  );
  const scripts = element.querySelectorAll('script[type="application/ld+json"]');
  expect(scripts).toHaveLength(1);
  const [, article, data] = JSON.parse(scripts[0].textContent!)["@graph"];
  const url = SITE_URL + study.path;
  expect(article).toMatchObject({
    "@type": "Article",
    "@id": url + "#article",
    isPartOf: { "@type": "CollectionPage", "@id": SITE_URL + "/research" },
    datePublished: study.published,
    dateModified: study.modified,
    headline: element.querySelector("h1")!.textContent,
    about: { "@id": url + "#data" },
  });
  expect(element.querySelector("time")!.dateTime).toBe(study.published);
  const download = "/datasets/" + study.file;
  expect(element.querySelectorAll(`a[download][href="${download}"]`)).toHaveLength(2);
  expect(data).toMatchObject({
    "@type": "Dataset",
    "@id": url + "#data",
    subjectOf: { "@id": article["@id"] },
    distribution: { contentUrl: SITE_URL + download, encodingFormat: "text/csv" },
  });
  const csv = datasets["../.." + download] as string;
  const columns = csv.split("\n")[0].split(",");
  expect(data.variableMeasured).toHaveLength(3);
  for (const field of data.variableMeasured) {
    expect(columns).toContain(field.propertyID);
    expect(field.unitText).toBe(field.propertyID.endsWith("_w") ? "W" : "V");
  }
});
