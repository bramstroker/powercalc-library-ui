# Powercalc Library Viewer

The public browser and analytics site for the [Powercalc profile library](https://library.powercalc.nl/).
It is a React Router application built with React, TypeScript, Material UI, TanStack Query, and MUI
X charts. Library and usage data come from the [Powercalc API](https://api.powercalc.nl).

## Using the library

Follow the [Quick Start](https://docs.powercalc.nl/quick-start/) to install Powercalc and let it
discover supported devices in Home Assistant. Use the library to check support or troubleshoot a
missing match. The library's **Export** menu downloads all filtered
results in their current sort order, across pages. JSON preserves arrays and null values. UTF-8 CSV
uses a comma between fields and `|` within lists. Both include profile URLs and contributor names.

[What's new](https://library.powercalc.nl/whats-new) offers an [RSS feed](https://library.powercalc.nl/whats-new/rss.xml)
of new profiles and measurement updates. The static build and the hourly content refresh generate
the feed from the first page of the changes API.

## Profile data license

The profile dataset, including measurements, profile data from the API and research CSVs
in `datasets/`, is available under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
When sharing, credit [Powercalc and its contributors](https://library.powercalc.nl/), link to
the source and license, indicate changes and keep supplied credits and notices. See the
[attribution example](https://library.powercalc.nl/about#license-heading).
This data license excludes software, usage analytics, article text and third-party assets.

## Requirements

- Node.js 26 LTS
- npm

## Local development

If you use nvm, run `nvm install` to select the Node.js version from `.nvmrc`.

```sh
npm install
npm run dev
```

The development server prints its local URL. To use another API, set `VITE_API_BASE_URL` before
starting the server.

## Shared components

Open `/style-guide` locally or follow **Developers → Library style guide** to try the directory
controls, cards, empty state, badges and theme colours. Visit `/style-guide#contributors` to preview
each tier and `/style-guide#metrics` to try the contributor overview and compare static and actionable counts. The examples use the
same components as the site. Directory components live in `src/components/shared/directory/`.
Use `SectionHeader` for sections and `MetricCard` for a number with a visible unit.

## External resources on profiles

The product page comes from the library's `product_url`. For Zigbee profiles, run
`npm run resources:update` to refresh `src/config/profileResources.json` from the Powercalc API,
[Zigbee2MQTT device list](https://github.com/Koenkk/zigbee2mqtt.io/blob/master/docs/supported-devices/README.md)
and [Blakadder device index](https://zigbee.blakadder.com/all.html). Review the generated diff
before committing. The site uses this snapshot during prerendering and client navigation.

Matches require the same vendor and model, allowing explicit vendor aliases and catalogue
variants. Conflicting socket types and ambiguous results are skipped. Use `overrides` in
`scripts/profile-resources.mjs` to choose a verified variant or suppress a match with `null`.

The [Update profile resources](.github/workflows/update-profile-resources.yml) workflow runs
daily at 06:47 UTC and can also be started manually on `master`. It runs `npm run resources:update`
and opens or updates a single pull request from `automation/profile-resources` when the snapshot
changes. Review the diff before merging. The workflow uses the built-in `GITHUB_TOKEN` and
requires “Allow GitHub Actions to create and approve pull requests” in the repository settings.

The weekly `npm run resources:check` flags existing links that no longer match their catalogue
entries. It checks catalogue membership without requesting every individual device page.

Matter links are reviewed separately in [matterResources.json](src/config/matterResources.json).
For each `manufacturer/model`, verify the variant and decimal vendor and product IDs against the
[CSA Distributed Compliance Ledger](https://on.dcl.csa-iot.org/dcl/model/models) and the CSA
certificate linked from Matter Alpha. Store the CSA product slug and the Matter Alpha path,
including its numeric suffix. Skip ambiguous variants. A numeric profile alias alone is
insufficient. These checks do not require any network requests during a build.

For Z-Wave, check the manufacturer, model and regional variant against the
[Z-Wave JS device configurations](https://github.com/zwave-js/zwave-js/tree/master/packages/config/config/devices).
Open the matching configuration in the [Config DB Browser](https://devices.zwave-js.io/) and
copy its canonical `jumpTo` value to [zwaveResources.json](src/config/zwaveResources.json).
When firmware splits a model across pages, add each page with a visible firmware range.
Only set `alliance` if the [Alliance catalogue](https://products.z-wavealliance.org/) identifies
the matching variant. Verify the IDs against the configuration's list of supported devices.
For example, the Neo Coolcam EU plug has product ID `0x1087` on a shared page starting at `0x0087`.

### Profile links for external sites

The site build and hourly content refresh publish five JSON objects under `/integrations/`.
Each maps a case-sensitive device identifier to a canonical Powercalc profile URL.
Only current profiles supporting the corresponding protocol with a unique match are included.

- [Zigbee2MQTT](https://library.powercalc.nl/integrations/zigbee2mqtt.json) uses the original
  model ID, including spaces (for example `RB 285 C`). White-label aliases are omitted.
- [Blakadder](https://library.powercalc.nl/integrations/blakadder.json) uses the page filename
  without `.html`, preserving the vendor and any socket suffix (for example `Ikea_LED1836G9-E27`).
- [Matter](https://library.powercalc.nl/integrations/matter.json) uses decimal `VID:PID` keys.
  For example, `4476:36868` (hex `0x117C:0x9004`) maps to the
  [IKEA KAJPLATS LED2404G6](https://library.powercalc.nl/profiles/ikea/led2404g6) profile.
  Look up the full pair and omit the link if there is no match.
- [Z-Wave JS](https://library.powercalc.nl/integrations/zwave-js.json) uses the Config DB Browser’s
  canonical `jumpTo` value, e.g. [`0x0131:0x0002:0x0003:0.0`](https://devices.zwave-js.io/?jumpTo=0x0131:0x0002:0x0003:0.0)
  for [Zipato RGBWE2](https://library.powercalc.nl/profiles/zipato/rgbwe2). The fields are
  manufacturer ID, product type, product ID and the configuration’s minimum firmware version.
  Use the shared page identifier, which can differ from a device’s actual firmware and regional IDs.
- [Z-Wave Alliance](https://library.powercalc.nl/integrations/zwave-alliance.json) uses the product
  page slug after `/z-wave-product/`, e.g. `range-extender-10` for the Zooz ZAC38.

## Electricity price defaults

Profiles and comparisons use [a static price list](src/config/electricityPrices.json).
A saved price, including zero, takes precedence. The browser region supplies a rate only
when its currency matches the selected currency. Otherwise the calculator uses the currency
default or leaves the field empty. Only user edits are saved.

Review the file twice a year. Enter indicative household prices per kWh in local currency,
rounded to two decimals. Use `byCurrency` for a general rate and `byRegion` for country
overrides. These estimates can include fixed charges spread across household consumption.

Sources for the December 2026 snapshot

- [Eurostat](https://ec.europa.eu/eurostat/databrowser/view/nrg_pc_204/default/table) for the first half of 2026. Use household band DC, all taxes included, national currencies and the EU average for EUR. Use GR for Greece.
- [CBS](https://www.cbs.nl/nl-nl/cijfers/detail/85592NED) for the Netherlands, November 2026. Add the contract supply rate and energy tax including VAT, excluding annual charges and credits.
- [Ofgem](https://www.ofgem.gov.uk/news/changes-energy-price-cap-between-1-january-and-31-march-2027) for GBP and [ElCom](https://www.elcom.admin.ch/de/faq-stromtarife) for CHF. Use the announced January 2027 rates.
- [US EIA](https://www.eia.gov/electricity/monthly/epm_table_grapher.php?t=epmt_5_06_b) for USD, residential average through October 2026.
- [Hydro-Québec](https://pannes.hydroquebec.com/data/documents-donnees/pdf/comparaison-prix-2025-en.pdf#page=6) for CAD and [AER](https://www.aer.gov.au/system/files/2026-12/Annual%20retail%20markets%20report%202025%E2%80%9326%20-%2030%20November%202026.pdf#page=29) for AUD. Use unweighted means of the 12 Canadian cities in 2025 and the six Australian regions in table 2.1 for 2025–26.
- [Compare Power](https://www.comparepower.co.nz/guides/average-power-bill-nz/) for the May 2026 New Zealand survey and [Japan's Agency for Natural Resources and Energy](https://www.enecho.meti.go.jp/about/special/johoteikyo/air_conditioner_2026.html) for the 2023–25 Japanese average.

## Quality checks

```sh
npm run type-check
npm run lint
npm test
npm run test:e2e
npm run format:check
npm run bundle:check # run after a production build
npm run performance:build
npm run performance:check
```

Playwright starts both the application and a local fixture API, so end-to-end tests do not depend
on production data or network availability. CI runs the regular suite with four workers by default;
set `E2E_WORKERS` to override that for a runner with different resources. The mobile performance
test runs separately against the production build so it cannot affect regular E2E timing.

`performance:build` creates a deterministic production build against a separate, representative
749-profile snapshot (see `e2e/performance/fixtures`).

`performance:check` then enforces the limits in `performance-budgets.json`: individual and
aggregate homepage JavaScript, JavaScript added by any other route, prerendered HTML and loader
data, initial homepage requests, plus mobile and desktop LCP, observed interaction latency, and
CLS. Runtime checks cover the homepage, Tuya manufacturer page and Aeotec ZW117 profile; a
JavaScript-disabled check verifies that initial profile attributes are visible in the generated HTML.
Tests use gzip delivery, 4× CPU slowdown, 150 ms latency and 1.6 Mbps download throughput.
They also measure time until the catalogue is usable, actual transferred JavaScript including
dynamic chunks, typo search, facets, pagination and profile navigation. Search latency runs from
the browser input event through debounce and the first paint after pagination updates; functional
assertions run separately so their polling and transport time do not inflate it. Separate cases cover
unavailable/slow analytics and growth to 2,996 profiles. Each scenario runs twice with fresh browser
contexts to catch intermittent loading shifts. Observed event latency in these scripted
interactions is a lab regression check, not a field INP percentile. Route-specific JavaScript means the
gzip size of modulepreloaded chunks that a route adds on top of the homepage's initial chunk set.
Collection routes have separate raw and compressed payload limits because they contain hundreds
of summaries and crawlable links; detail-page limits remain unchanged.

Budget runs disable Playwright tracing because recording DOM snapshots and screenshots adds
work inside the throttled browser and distorts interaction timings. Failed runs still retain
screenshots, error context and layout-shift metrics. To diagnose a failure separately, run
`npx playwright test --config playwright.performance.config.ts --trace on`; use that trace to
inspect behavior, not to establish performance timings.

The [September 2026 performance investigation](docs/performance-investigation.md) documents the
PageSpeed findings, rendering fixes and remaining sources of delay. Set `PERFORMANCE_DEBUG=1`
when running `performance:check` to print all observed layout-shift sources.

### Structured data

Pull requests validate the prerendered fixture. The production Docker build runs the same
checks on the full library before publishing. To check a local build in `build/client`, run

```sh
docker build --target schema-validator -t powercalc-schema-validator .
docker run --rm --network=none -v "$PWD/build/client:/site:ro" powercalc-schema-validator
npm run datasets:check
```

The validator image uses a pinned [schema-test](https://github.com/codetot-web/schema-test)
revision and its bundled Schema.org vocabulary. It checks every generated `index.html` for
JSON-LD and validates types, properties and nested entities. Errors fail the build.

`datasets:check` also checks the homepage, device profiles and research articles against selected
[Google Dataset requirements](https://developers.google.com/search/docs/appearance/structured-data/dataset).
These include names, descriptions, download URLs and dataset relationships. For example, Schema.org
allows a `CreativeWork` in `hasPart`, while Google expects a URL or a complete `Dataset` there
for datasets. Both checks run offline once the image and dependencies are available.

## Production build

```sh
npm run build
```

The build downloads and optimizes contributor avatars, prerenders canonical library routes, and
generates entity-specific social cards, `sitemap.xml`, plus legacy Nginx redirect mappings in
`build/`. Useful overrides are:

- `LIBRARY_API_URL` — API endpoint used by build-time scripts
- `VITE_API_BASE_URL` — API origin embedded in the application
- `SITE_URL` — canonical origin used by the sitemap generator
- `AVATARS_OUTPUT_DIR` and `AVATAR_SIZE` — avatar generation settings

Profile pages include the power readings, available variants and default selection in the HTML
and route data. The build and hourly refresh share a pool of six workers to read missing details
from the profile API and the original model files. A failed lookup falls back to the live API for
that profile. Other variants, graphs and the full JSON document load on demand. Electricity costs
use the visitor’s own currency and tariff after hydration.

## Refreshing content without rebuilding

The pages are prerendered from library and analytics data that changes through the day, while
the application itself changes only when the code does. `npm run prerender` renders the documents
again against a build that already exists, writing HTML, `.data` and the SPA fallback without
touching `/assets`:

```sh
npm run prerender -- --out build/client
```

It renders the same set of paths the build does — the routes that take no parameters plus one page
per library entity — and refreshes every profile's social card. `--out` defaults to `build/client`,
`--server` to `build/server/index.js`.

In production this runs as the `renderer` image built from the same commit as the serving container
(`docker compose run --rm renderer`), so a content refresh needs no image build, no container
recreate, and leaves every content-hashed asset URL — and the tabs holding them open — intact. The
`Refresh content` workflow runs after Powercalc publishes a catalogue and on an hourly schedule.
It reads `profile_library/library.json` at the current Powercalc master commit so the first render
includes new devices even while the API still serves a cached catalogue.

Each refresh fetches the catalogue once and seeds the renderer’s query cache before the first
route. Documents, the sitemap, redirects, integration links and social cards use that same snapshot.
Both builds and refreshes finish rendering HTML before starting the social card workers.
The renderer allows 30 seconds per HTML render. The refresh log reports the snapshot time, API
request durations and HTTP statuses, elapsed time per route (including loader data), and totals
for the document, sitemap and social card stages. A failed stage stops publication.

Direct page requests only serve published HTML; unknown and removed entities return HTTP 404.
New profiles become directly accessible after the next successful content refresh. Previous model
IDs supplied as `legacy_ids` redirect permanently to the current profile, preserving query strings.
For Tuya profiles that moved to another manufacturer, `scripts/generate-sitemap.mjs` also maps
the old model IDs and slugs. A redirect is only generated if the destination still exists and
the original URL has not been reused.
Each refresh installs and validates the generated redirect map and gracefully reloads Nginx.
Changed or removed redirects are included in the CDN purge; their acknowledgement is retained
alongside the content manifest so failed purges can be retried.

The catalogue uses the full library API response. The build writes a content hash manifest.
Hourly refreshes render into `/documents/next`, compare
against the serving manifest, and publish only changed files while removing obsolete files.
Only affected canonical URLs, trailing-slash/index variants and loader payloads are purged;
only changed canonical URLs are warmed. The manifest is acknowledged after publishing, purging
and warming succeed, so a failed run can retry the same delta. Pages with query parameters bypass
CDN document caching to avoid unbounded stale variants. Code deployments still invalidate the
whole cache because their asset graph changes. Deploy the new serving and renderer images together
before using this refresh workflow. Rendering itself still visits every route; this optimization
reduces copying, cache invalidation and warm-up traffic.

Brand icons and the social sharing card are generated from `public/favicon.svg`:

```sh
npm run assets:generate
```

## Container image

```sh
docker build --platform=linux/amd64 -t powercalc-library-ui .
docker image tag powercalc-library-ui bramgerritsen/powercalc-library-ui:latest
docker push bramgerritsen/powercalc-library-ui:latest
```

The `Deploy` workflow pushes both images to GHCR tagged with the commit SHA, and the server pulls
only the layers it does not have yet. The deployed tag is recorded as `IMAGE_TAG` in the server's
`.env`, which is what keeps the hourly `renderer` in lockstep with the serving container. The five
newest builds stay on the server; to roll back, point `IMAGE_TAG` at an earlier SHA and run
`docker compose up -d`.

Before replacing the running container, the deployment saves its hashed JavaScript files
in `retained-assets/` on the host. Nginx serves the current build first and uses this read-only
archive for older tabs and crawlers. Each deployment removes files retired more than seven days
ago. Missing assets return HTTP 404 with `no-store` for browsers and Cloudflare.
