import assert from "node:assert/strict";
import { globSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { load } from "cheerio";
import { validateJsonLd } from "schema-test";

export const checkSchema = (html) => {
  const $ = load(html);
  const scripts = $('script[type="application/ld+json"]');
  assert(scripts.length, "Missing JSON-LD");
  for (const script of scripts) {
    const data = JSON.parse($(script).text());
    // schema-test accepts arbitrary contexts. Our pages always declare Schema.org.
    assert.match(data["@context"] ?? "", /^https:\/\/schema\.org\/?$/u, "Invalid JSON-LD @context");
    const { entities, errors } = validateJsonLd(data);
    if (errors.length) {
      throw new Error(
        errors.map(({ path, code, message }) => `${path ?? code}: ${message}`).join("\n"),
      );
    }
    assert(entities.length, "Empty JSON-LD graph");
  }
};

if (import.meta.main) {
  const directory = resolve(process.argv[2] ?? "/site");
  const pages = globSync("**/index.html", { cwd: directory });
  assert(pages.length, `No prerendered pages found in ${directory}`);
  let failures = 0;
  for (const page of pages) {
    try {
      checkSchema(readFileSync(resolve(directory, page), "utf8"));
    } catch (error) {
      if (++failures <= 10) console.error(`${page}: ${error.message}`);
    }
  }
  console.log(`Checked Schema.org JSON-LD on ${pages.length} pages. ${failures} failed.`);
  if (failures) process.exitCode = 1;
}
