import assert from "node:assert/strict";
import { test } from "node:test";

import { checkDatasetPage } from "./check-datasets.mjs";

const dataset = {
  "@type": "Dataset",
  name: "Power profile",
  description: "Measured standby power and maximum power for a smart bulb.",
};
const url = "https://library.powercalc.nl/#dataset";
const page = (...nodes) =>
  `<script type="application/ld+json">${JSON.stringify({ "@graph": nodes })}</script>`;

test("accepts URL references, complete subdatasets and single downloads", () => {
  checkDatasetPage(
    page(
      { "@type": "Article", isPartOf: { "@id": url } },
      {
        ...dataset,
        hasPart: [url, dataset],
        isPartOf: url,
        distribution: { "@type": "DataDownload", contentUrl: "https://example.org/data.csv" },
      },
    ),
  );
});

test("rejects the Search Console hasPart warning and incomplete nested datasets", () => {
  const measurements = { "@type": "CreativeWork", name: "Power measurements" };
  assert.throws(() => checkDatasetPage(page({ ...dataset, hasPart: measurements })), /hasPart/);
  assert.throws(
    () => checkDatasetPage(page({ ...dataset, isPartOf: [url, { ...dataset, name: "" }] })),
    /isPartOf\[1\]\.name/,
  );
});

test("rejects missing or duplicate datasets, invalid descriptions and broken download URLs", () => {
  assert.throws(() => checkDatasetPage("<html></html>"), /exactly one Dataset/);
  assert.throws(() => checkDatasetPage(page(dataset) + page(dataset)), /exactly one Dataset/);
  assert.throws(() => checkDatasetPage(page({ ...dataset, description: "Short" })), /description/);
  const download = { "@type": "DataDownload", contentUrl: "/relative" };
  assert.throws(
    () => checkDatasetPage(page({ ...dataset, distribution: [download] })),
    /contentUrl/,
  );
});
