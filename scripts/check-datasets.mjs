import assert from "node:assert/strict";
import { globSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { JSDOM } from "jsdom";

import { studies } from "../src/config/research.mjs";

const isWebUrl = (value) =>
  typeof value === "string" && ["http:", "https:"].includes(URL.parse(value)?.protocol);

// Google restricts Dataset relationships more than Schema.org does.
// https://developers.google.com/search/docs/appearance/structured-data/dataset
const checkDataset = (dataset, path) => {
  assert(dataset?.["@type"] === "Dataset", `${path} must be a URL or a Dataset`);
  assert(typeof dataset.name === "string" && dataset.name.trim(), `${path}.name is required`);
  const length =
    typeof dataset.description === "string" ? [...dataset.description.trim()].length : 0;
  assert(length >= 50 && length <= 5000, `${path}.description must contain 50–5000 characters`);

  for (const field of ["hasPart", "isPartOf", "distribution"]) {
    if (!(field in dataset)) continue;
    const values = Array.isArray(dataset[field]) ? dataset[field] : [dataset[field]];
    assert(values.length, `${path}.${field} is empty`);
    values.forEach((value, index) => {
      const property = `${path}.${field}[${index}]`;
      if (field === "distribution") {
        assert(value?.["@type"] === "DataDownload", `${property} must be a DataDownload`);
        assert(isWebUrl(value.contentUrl), `${property}.contentUrl must be an absolute web URL`);
      } else if (!isWebUrl(value)) {
        checkDataset(value, property);
      }
    });
  }
};

export const checkDatasetPage = (html) => {
  const scripts = JSDOM.fragment(html).querySelectorAll('script[type="application/ld+json"]');
  const datasets = [...scripts]
    .flatMap((script) => JSON.parse(script.textContent)["@graph"])
    .filter((node) => node?.["@type"] === "Dataset");
  assert.equal(datasets.length, 1, "Expected exactly one Dataset in the JSON-LD graph");
  checkDataset(datasets[0], "Dataset");
};

if (import.meta.main) {
  const directory = resolve(process.argv[2] ?? "build/client");
  const profiles = globSync("profiles/**/index.html", { cwd: directory });
  assert(profiles.length, `No prerendered profiles found in ${directory}. Run the build first.`);
  const articles = Object.values(studies).map(({ path }) => `${path.slice(1)}/index.html`);
  const pages = ["index.html", ...articles, ...profiles];
  let failures = 0;
  for (const page of pages) {
    try {
      checkDatasetPage(readFileSync(resolve(directory, page), "utf8"));
    } catch (error) {
      if (++failures <= 10) console.error(`${page}: ${error.message}`);
    }
  }
  console.log(`Checked Dataset JSON-LD on ${pages.length} pages. ${failures} failed.`);
  if (failures) process.exitCode = 1;
}
