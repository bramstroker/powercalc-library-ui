/**
 * Renders the prerendered documents against a build that already exists.
 *
 * `react-router build` normally does this as part of the build, which ties a content refresh to a
 * full rebuild: new asset hashes, a new image, and a container swap, for pages whose only change is
 * data fetched from the API. Driving the server build directly separates the two, so the hourly
 * refresh rewrites documents while the running container keeps serving the same `/assets`.
 *
 * The request shapes below mirror `@react-router/dev`'s own prerender step, because the documents
 * have to be byte-identical to what a build would have produced:
 *
 *   - a route with a loader is asked for `<path>.data` first, and the payload is handed to the
 *     document render through `X-React-Router-Prerender-Data` so the loaders run exactly once;
 *   - the document request carries a trailing slash and is written to `<path>/index.html`;
 *   - `X-React-Router-SPA-Mode` produces `__spa-fallback.html` for parity with the build output;
 *     production Nginx does not serve it, so missing routes return HTTP 404.
 */

import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { PerformanceObserver } from "node:perf_hooks";
import { fileURLToPath, pathToFileURL } from "node:url";

import {
  DEFAULT_LIBRARY_API_URL,
  collectDocumentPaths,
  fetchLibrary,
  generateSitemap,
} from "./generate-sitemap.mjs";
import { generateProfileSocialImages } from "./generate-profile-social-images.mjs";

// Must be set before anything React-adjacent is loaded, which is why `react-router` is imported
// dynamically below: a static import is evaluated before any statement in this module. `react`
// picks its development or production build the first time it is required, and outside production
// MUI labels every generated class (`css-74xscf-MuiPaper-root` instead of `css-409fza`). Those
// names do not match the ones the production client bundle generates, so a hydrating page would
// restyle itself — and a development `react` against a production `react-dom/server` throws.
process.env.NODE_ENV ??= "production";

const { createRequestHandler, matchRoutes } = await import("react-router");

/** React Router drops the header rather than emit one this large; the render then refetches. */
const PRERENDER_DATA_HEADER_LIMIT = 8 * 1024;

/**
 * Every document the site serves: the routes that take no parameters plus one page per library
 * entity. This is the same list `react-router.config.ts` hands the build, so a refresh replaces
 * exactly the set of documents a build would have produced.
 */
export const collectPrerenderPaths = collectDocumentPaths;

/**
 * Lets an existing `ssr:false` server build render entities added after the image was built.
 *
 * React Router rejects build requests whose path is absent from `serverBuild.prerender`. The
 * module namespace itself is immutable, so retain the exported array and replace its contents.
 */
export const refreshPrerenderAllowlist = (serverBuild, paths) => {
  if (!Array.isArray(serverBuild.prerender)) {
    throw new Error("Prerender: the server build does not export a prerender path array");
  }

  serverBuild.prerender.splice(0, serverBuild.prerender.length, ...paths);
};

/** Rebuilds the route tree `matchRoutes` needs from the flat route table the server build exports. */
export const buildRouteTree = (routes, parentId = "") =>
  Object.values(routes)
    .filter((route) => (route.parentId ?? "") === parentId)
    .map((route) =>
      route.index
        ? { id: route.id, path: route.path, index: true }
        : { id: route.id, path: route.path, children: buildRouteTree(routes, route.id) },
    );

/** `/manufacturers/signify` -> `/manufacturers/signify.data`, matching the client's fetch. */
export const dataPath = (path) => (path.endsWith("/") ? `${path}_.data` : `${path}.data`);

const documentUrl = (path) => `http://localhost${path.endsWith("/") ? path : `${path}/`}`;

const assertOk = (response, path, kind) => {
  if (response.status === 200 || response.status === 202) return;
  throw new Error(
    `Prerender (${kind}): received HTTP ${response.status} from the server build for ${path}`,
  );
};

/**
 * Renders one path into the files it contributes to the build directory.
 *
 * @returns `{ path, contents }` entries, where `path` is relative to the output directory.
 */
export const renderPath = async (handler, path, { withData }) => {
  const files = [];
  const headers = new Headers();

  if (withData) {
    const response = await handler(new Request(`http://localhost${dataPath(path)}`));
    assertOk(response, path, "data");

    const data = await response.text();
    files.push({ path: dataPath(path), contents: data });

    const encoded = encodeURI(data);
    if (encoded.length < PRERENDER_DATA_HEADER_LIMIT) {
      headers.set("X-React-Router-Prerender-Data", encoded);
    }
  }

  // React Router writes resource responses to their exact path, without an HTML wrapper.
  if (path.endsWith(".xml")) {
    const response = await handler(new Request(`http://localhost${path}`));
    assertOk(response, path, "resource");
    files.push({ path, contents: await response.text() });
    return files;
  }

  const response = await handler(new Request(documentUrl(path), { headers }));
  assertOk(response, path, "html");
  files.push({ path: `${path}/index.html`, contents: await response.text() });

  return files;
};

/** Retain the build's SPA shell for parity; production Nginx returns 404 for missing routes. */
export const renderSpaFallback = async (handler) => {
  const response = await handler(
    new Request("http://localhost/", { headers: { "X-React-Router-SPA-Mode": "yes" } }),
  );
  assertOk(response, "/__spa-fallback.html", "spa");

  const html = await response.text();
  if (!html.includes("window.__reactRouterContext =")) {
    throw new Error("Prerender (spa): the fallback document cannot hydrate without `<Scripts />`");
  }

  return [{ path: "/__spa-fallback.html", contents: html }];
};

const writeFiles = async (outDir, files, onFile) => {
  for (const file of files) {
    const outputPath = join(outDir, ...file.path.replace(/^\/+/u, "").split("/"));
    await mkdir(dirname(outputPath), { recursive: true });
    await writeFile(outputPath, file.contents, "utf8");
    onFile?.(outputPath);
  }
};

const timed = async (label, run, log) => {
  const started = performance.now();
  let completed = false;
  try {
    const result = await run();
    completed = true;
    return result;
  } finally {
    log?.(
      `[refresh] ${label} ${completed ? "completed" : "failed"} in ${Math.round(performance.now() - started)} ms`,
    );
  }
};

// Observe native fetch in the server bundle too, without replacing fetch or
// logging query strings. Resource timings include downloading the response body.
const observeRequests = (log) => {
  const report = (entries) => {
    for (const entry of entries) {
      if (entry.initiatorType !== "fetch") continue;
      const url = new URL(entry.name);
      if (url.protocol !== "http:" && url.protocol !== "https:") continue;
      log(
        `[refresh] API ${url.host}${url.pathname} ${entry.responseStatus || "failed"} in ${Math.round(entry.duration)} ms`,
      );
    }
  };
  const observer = new PerformanceObserver((list) => report(list.getEntries()));
  observer.observe({ type: "resource" });
  return () => {
    report(observer.takeRecords());
    observer.disconnect();
  };
};

/**
 * React Router honours `X-React-Router-Prerender-Data` and `X-React-Router-SPA-Mode` only while
 * this is set, so that a deployed server cannot be steered by client-supplied headers. Without it
 * the loaders run a second time for the document and the SPA fallback comes back as a fully
 * rendered home page instead of the empty shell.
 */
const withBuildRequests = async (log, run) => {
  const stop = log && observeRequests(log);
  const previous = process.env.IS_RR_BUILD_REQUEST;
  process.env.IS_RR_BUILD_REQUEST = "yes";
  try {
    return await run();
  } finally {
    stop?.();
    if (previous === undefined) delete process.env.IS_RR_BUILD_REQUEST;
    else process.env.IS_RR_BUILD_REQUEST = previous;
  }
};

export const prerender = async ({
  serverBuild,
  outDir,
  apiUrl = DEFAULT_LIBRARY_API_URL,
  onFile,
  log,
  sitemap,
}) =>
  withBuildRequests(log, async () => {
    const library = await timed("Library snapshot", () => fetchLibrary(apiUrl), log);
    serverBuild.entry.module.seedPrerenderLibrary(library);
    const paths = collectPrerenderPaths(library);
    refreshPrerenderAllowlist(serverBuild, paths);

    const handler = createRequestHandler(serverBuild, "production");
    const routeTree = buildRouteTree(serverBuild.routes);

    const renderDocuments = async () => {
      // Serial by design. The application query client is process-wide during static rendering, so
      // concurrent renders would observe and mutate each other's Suspense state — the same reason
      // `react-router.config.ts` pins the build's own prerender concurrency to 1.
      for (const path of paths) {
        const matches = matchRoutes(routeTree, `${path}/`.replace(/\/\/+/gu, "/"));
        if (!matches) throw new Error(`Prerender: no route matches ${path}`);

        const withData = matches.some(
          (match) => serverBuild.routes[match.route.id]?.module?.loader,
        );
        const files = await timed(
          `Render ${path}`,
          () => renderPath(handler, path, { withData }),
          log,
        );
        await writeFiles(outDir, files, onFile);
      }

      await writeFiles(outDir, await renderSpaFallback(handler), onFile);
    };

    await timed(`Documents (${paths.length} routes)`, renderDocuments, log);
    if (sitemap)
      await timed("Sitemap and redirects", () => generateSitemap({ ...sitemap, library }), log);
    await timed(
      "Social cards",
      () => generateProfileSocialImages({ library, outDir, onFile }),
      log,
    );

    return paths.length;
  });

const parseArgs = (argv) => {
  const args = new Map();
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (!arg.startsWith("--")) continue;
    const [flag, inline] = arg.slice(2).split("=");
    args.set(flag, inline ?? argv[++index]);
  }
  return args;
};

const isMainModule = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMainModule) {
  const args = parseArgs(process.argv.slice(2));
  const outDir = resolve(args.get("out") ?? "build/client");
  const serverPath = resolve(args.get("server") ?? "build/server/index.js");

  const count = await prerender({
    serverBuild: await import(pathToFileURL(serverPath).href),
    outDir,
    apiUrl: process.env.LIBRARY_API_URL ?? DEFAULT_LIBRARY_API_URL,
    log: console.log,
    sitemap: process.env.SITEMAP_OUTPUT && {
      outputPath: process.env.SITEMAP_OUTPUT,
      redirectsOutputPath: process.env.NGINX_REDIRECTS_OUTPUT,
      siteUrl: process.env.SITE_URL,
    },
  });

  console.log(`Prerendered ${count} paths into ${outDir}`);
}
