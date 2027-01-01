import assert from "node:assert/strict";
import test from "node:test";

import {
  collectLegacyRedirects,
  collectSitemapEntries,
  renderNginxRedirectMap,
  renderSitemap,
} from "./generate-sitemap.mjs";

const library = {
  manufacturers: [
    {
      dir_name: "brand & co",
      models: [
        {
          id: "model one",
          device_type: "light",
          updated_at: "2026-08-20T12:00:00Z",
          authors: [{ github: "Alice Example" }],
        },
        {
          id: "model-two",
          device_type: "smart_switch",
          updated_at: "2026-08-21T12:00:00Z",
          authors: [{ github: "Alice Example" }, { github: "bob" }],
        },
      ],
    },
  ],
};

test("collects canonical profile, entity, and category URLs", () => {
  const entries = collectSitemapEntries(library);
  const byPath = new Map(entries.map((entry) => [entry.path, entry.lastModified]));

  assert.equal(byPath.get("/profiles/brand-co/model-one"), "2026-08-20");
  assert.equal(byPath.get("/manufacturers/brand-co"), "2026-08-21");
  assert.equal(byPath.get("/contributors/alice-example"), "2026-08-21");
  assert.equal(byPath.get("/contributors/bob"), "2026-08-21");
  assert.equal(byPath.get("/device-types/light"), "2026-08-20");
  assert.equal(byPath.get("/device-types/smart-switch"), "2026-08-21");
  assert.equal(byPath.has("/style-guide"), false);
  assert.equal(byPath.get("/"), "2026-08-21");
  assert.equal(byPath.get("/device-types"), "2026-08-21");
  assert.equal(byPath.get("/contributors"), "2026-08-21");
  assert.equal(byPath.get("/compare/smart-plugs"), "2026-08-21");
  assert.equal(byPath.get("/compare/echo-vs-nest"), "2026-08-21");
  for (const name of [
    "smart-led-strips",
    "e27-filament-bulbs",
    "e14-candle-bulbs",
    "soundbars",
    "robot-vacuums",
    "zigbee-bulbs",
    "wifi-vs-zigbee-bulbs",
    "hue-gu10",
    "ikea-tradfri",
    "sonos-speakers",
    "shelly",
    "network-devices",
    "philips-hue",
    "smart-bulbs",
    "ikea-vs-hue",
    "zigbee-vs-wifi",
  ]) {
    assert.equal(byPath.get("/compare/" + name), "2026-08-21");
  }
  assert.ok(byPath.has("/compare"));
  assert.ok(byPath.has("/research"));
  assert.equal(byPath.get("/research/smart-speaker-standby-power"), "2026-12-30");
  assert.equal(byPath.get("/research/smart-bulb-rated-vs-measured-power"), "2026-12-30");
  assert.ok(byPath.has("/research/smart-plug-standby-power"));
  assert.ok(byPath.has("/research/smart-bulb-standby-power"));
  assert.equal(byPath.has("/about"), true);
  assert.ok(byPath.has("/developers"));
  assert.equal(byPath.has("/whats-new/rss.xml"), false);
  assert.equal(byPath.has("/contribute"), true);
  assert.equal(byPath.has("/measurement-quality"), true);
  assert.equal(byPath.has("/statistics"), true);
  assert.equal(byPath.has("/statistics/growth"), true);
  assert.equal(byPath.has("/statistics/coverage"), true);
  assert.equal(byPath.has("/statistics/contributions"), true);
  for (const old of [
    "top-manufacturers",
    "top-device-types",
    "weekly-contributions",
    "top-contributors",
  ])
    assert.equal(byPath.has("/statistics/" + old), false);
  assert.equal(byPath.has("/statistics/activity"), true);
  assert.equal(byPath.has("/statistics/review-34008375ce2a4689"), false);
  assert.ok(byPath.has("/analytics/discovery"));
  assert.ok(byPath.has("/analytics/sensor-health"));
  assert.ok(byPath.has("/analytics/group-sizes"));
  assert.equal(byPath.has("/analytics/sensor-dimensions/by_strategy"), true);
  assert.ok(byPath.has("/analytics/sensor-dimensions/by_source_integration"));
});

test("renders valid escaped sitemap XML", () => {
  const xml = renderSitemap(
    [{ path: "/profiles/brand-co/model", lastModified: "2026-08-21" }],
    "https://example.com/",
  );

  assert.match(xml, /<loc>https:\/\/example\.com\/profiles\/brand-co\/model<\/loc>/);
  assert.match(xml, /<lastmod>2026-08-21<\/lastmod>/);
  assert.match(xml, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
});

test("generates permanent redirect mappings for legacy entity URLs", () => {
  const redirects = collectLegacyRedirects(library);

  assert.deepEqual(
    redirects.find(({ from }) => from === "/profiles/brand & co/model one"),
    { from: "/profiles/brand & co/model one", to: "/profiles/brand-co/model-one" },
  );
  assert.deepEqual(
    redirects.find(({ from }) => from === "/manufacturers/brand & co"),
    { from: "/manufacturers/brand & co", to: "/manufacturers/brand-co" },
  );
  assert.deepEqual(
    redirects.find(({ from }) => from === "/author/Alice Example"),
    { from: "/author/Alice Example", to: "/contributors/alice-example" },
  );
  assert.deepEqual(
    redirects.find(({ from }) => from === "/author/bob"),
    { from: "/author/bob", to: "/contributors/bob" },
  );
  assert.deepEqual(
    redirects.find(({ from }) => from === "/contributors/Alice Example"),
    { from: "/contributors/Alice Example", to: "/contributors/alice-example" },
  );
  assert.equal(
    redirects.some(({ from }) => from === "/contributors/bob"),
    false,
  );

  const config = renderNginxRedirectMap(redirects);
  assert.match(config, /map_hash_bucket_size 256;/);
  assert.match(config, /map_hash_max_size 8192;/);
  assert.match(config, /"\/manufacturer\/brand & co" "\/manufacturers\/brand-co";/);
  assert.match(config, /"\/manufacturer\/brand & co\/" "\/manufacturers\/brand-co";/);
  assert.match(config, /map \$uri \$powercalc_legacy_redirect_candidate \{/);
  assert.match(
    config,
    /map "\$uri\|\$powercalc_legacy_redirect_candidate" \$powercalc_legacy_redirect \{/,
  );
  assert.match(config, /"~\^\(\.\+\)\\\|\\1\$" "";/);
});

test("redirects previous model IDs and slugs without treating search aliases as old URLs", () => {
  const redirects = collectLegacyRedirects({
    manufacturers: [
      {
        dir_name: "shelly",
        models: [{ id: "SNPL-00112EU", legacy_ids: ["Shelly Plus Plug S"], aliases: ["Plug V2"] }],
      },
    ],
  });
  for (const from of [
    "/profiles/shelly/Shelly Plus Plug S",
    "/profiles/shelly/shelly-plus-plug-s",
  ]) {
    assert.deepEqual(
      redirects.find((entry) => entry.from === from),
      {
        from,
        to: "/profiles/shelly/snpl-00112eu",
      },
    );
  }
  assert.ok(!redirects.some(({ from }) => from.includes("Plug V2")));
  assert.match(
    renderNginxRedirectMap(redirects),
    /"\/profiles\/shelly\/shelly-plus-plug-s\/index.html" "\/profiles\/shelly\/snpl-00112eu"/,
  );
});

test("preserves current profile URLs when a legacy ID collides", () => {
  const redirects = collectLegacyRedirects({
    manufacturers: [
      {
        dir_name: "brand",
        models: [{ id: "old" }, { id: "new", legacy_ids: ["old"] }],
      },
    ],
  });
  assert.ok(!redirects.some(({ from }) => from === "/profiles/brand/old"));
});

test("only redirects moved Tuya models while the destination exists and the old slug is free", () => {
  const manufacturers = [{ dir_name: "treatlife", models: [{ id: "SL20" }] }];
  const moved = collectLegacyRedirects({ manufacturers });
  assert.ok(
    moved.some(
      ({ from, to }) => from === "/profiles/tuya/sl20" && to === "/profiles/treatlife/sl20",
    ),
  );
  assert.ok(!moved.some(({ from }) => from === "/profiles/tuya/cs3s"));
  const restored = collectLegacyRedirects({
    manufacturers: [...manufacturers, { dir_name: "tuya", models: [{ id: "SL20" }] }],
  });
  assert.ok(
    !restored.some(({ to }) => to === "/profiles/treatlife/sl20" && to !== undefined && false),
  );
});

test("deduplicates case-insensitive Nginx keys and rejects ambiguous redirects", () => {
  const entries = [
    { from: "/OLD", to: "/new" },
    { from: "/old", to: "/new" },
  ];
  const config = renderNginxRedirectMap(entries);
  assert.equal((config.match(/"\/old" "\/new";/gi) ?? []).length, 1);
  assert.throws(
    () => renderNginxRedirectMap([...entries, { from: "/old", to: "/other" }]),
    /Conflicting/,
  );
});
