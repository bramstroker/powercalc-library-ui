# Powercalc Library Viewer

The public browser and analytics site for the [Powercalc profile library](https://library.powercalc.nl/).
It is a React Router application built with React, TypeScript, Material UI, TanStack Query, and MUI
X charts. Library and usage data come from the [Powercalc API](https://api.powercalc.nl).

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

## External resources on profiles

The product page comes from the library's `product_url`. For Zigbee profiles, run
`npm run resources:update` to refresh `src/config/profileResources.json` from the Powercalc API,
[Zigbee2MQTT device list](https://github.com/Koenkk/zigbee2mqtt.io/blob/master/docs/supported-devices/README.md)
and [Blakadder device index](https://zigbee.blakadder.com/all.html). Review the generated diff
before committing. The site uses this snapshot during prerendering and client navigation.

Matches require the same vendor and model, allowing explicit vendor aliases and catalogue
variants. Conflicting socket types and ambiguous results are skipped. Use `overrides` in
`scripts/profile-resources.mjs` to choose a verified variant or suppress a match with `null`.
The weekly `npm run resources:check` flags existing links that no longer match their catalogue
entries. It checks catalogue membership without requesting every individual device page.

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
`Refresh content` workflow does this hourly.

Direct page requests only serve published HTML; unknown and removed entities return HTTP 404.
New profiles become directly accessible after the next successful content refresh. Previous model
IDs supplied as `legacy_ids` redirect permanently to the current profile, preserving query strings.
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
