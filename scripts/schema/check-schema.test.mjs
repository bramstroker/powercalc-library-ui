import assert from "node:assert/strict";
import { test } from "node:test";

import { checkSchema } from "./check-schema.mjs";

const page = (...nodes) =>
  `<script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org",
    "@graph": nodes,
  })}</script>`;

test("validates nested entities, inherited properties and references within a graph", () => {
  const id = "https://example.org/#author";
  checkSchema(
    page(
      { "@type": "ProfilePage", mainEntity: { "@id": id }, mentions: { "@type": "ItemList" } },
      { "@type": "Person", "@id": id, name: "Alice" },
    ),
  );
  assert.throws(
    () => checkSchema(page({ "@type": "ProfilePage", hasPart: { "@type": "ItemList" } })),
    /ProfilePage\.hasPart/,
  );
});

test("catches unknown types and properties in any script", () => {
  const valid = page({ "@type": "WebPage" });
  assert.throws(() => checkSchema(valid + page({ "@type": "UnknownType" })), /UnknownType/);
  assert.throws(
    () => checkSchema(page({ "@type": "Article", author: { "@type": "Person", naem: "Alice" } })),
    /naem/,
  );
});

test("rejects missing, empty, malformed and incorrectly scoped markup", () => {
  assert.throws(() => checkSchema("<html></html>"), /Missing JSON-LD/);
  assert.throws(() => checkSchema(page()), /Empty JSON-LD/);
  assert.throws(() => checkSchema('<script type="application/ld+json">{</script>'), SyntaxError);
  assert.throws(() => checkSchema(page().replace("schema.org", "example.org")), /@context/);
});
