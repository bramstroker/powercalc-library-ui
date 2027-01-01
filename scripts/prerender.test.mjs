import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";

import {
  buildRouteTree,
  collectPrerenderPaths,
  dataPath,
  prerender,
  refreshPrerenderAllowlist,
  renderPath,
  renderSpaFallback,
} from "./prerender.mjs";

const library = {
  manufacturers: [
    {
      dir_name: "signify",
      models: [
        {
          id: "lct010",
          device_type: "light",
          updated_at: "2026-08-01",
          authors: [{ github: "bramstroker" }],
        },
      ],
    },
  ],
};

const html = (body = "<html></html>") =>
  new Response(body, { headers: { "content-type": "text/html" } });

/** Records what the render asked for, so the request shapes can be asserted. */
const recordingHandler = (respond) => {
  const requests = [];
  const handler = async (request) => {
    requests.push(request);
    return respond(request);
  };
  return { handler, requests };
};

describe("collectPrerenderPaths", () => {
  it("covers the parameterless routes and every library entity", () => {
    const paths = collectPrerenderPaths(library);

    assert.ok(paths.includes("/"));
    assert.ok(paths.includes("/statistics/top-contributors"));
    assert.ok(paths.includes("/profiles/signify/lct010"));
    assert.ok(paths.includes("/manufacturers/signify"));
    assert.ok(paths.includes("/contributors/bramstroker"));
    assert.ok(paths.includes("/manufacturers"));
    assert.ok(paths.includes("/device-types/light"));
    assert.ok(paths.includes("/contribute"));
    assert.ok(paths.includes("/whats-new/rss.xml"));
    assert.ok(paths.includes("/compare/custom"));
    assert.ok(paths.includes("/about"));
    assert.ok(paths.includes("/style-guide"));
    assert.ok(paths.includes("/statistics/review-34008375ce2a4689"));
    assert.ok(paths.includes("/measurement-quality"));
  });

  it("decodes escaped slugs, because that is the form the router matches against", () => {
    const paths = collectPrerenderPaths({
      manufacturers: [{ dir_name: "signify", models: [{ id: "日本" }] }],
    });

    assert.ok(paths.includes("/profiles/signify/日本"));
  });

  it("keeps every sitemap route in the Nginx React Router allowlist", async () => {
    const nginxConfig = await readFile(new URL("../etc/nginx.conf", import.meta.url), "utf8");
    const routeLocation = nginxConfig.match(/^\s*location ~ (\^\/\(.*\)\/\?\$) \{$/mu)?.[1];
    assert.ok(routeLocation, "Nginx React Router location was not found");

    const routePattern = new RegExp(routeLocation, "u");
    for (const path of collectPrerenderPaths(library).filter(
      (path) => path !== "/" && !path.endsWith(".xml"),
    )) {
      assert.match(path, routePattern, `${path} must resolve without a redirect`);
      assert.match(`${path}/`, routePattern, `${path}/ must remain a supported route variant`);
    }
  });
});

describe("refreshPrerenderAllowlist", () => {
  it("replaces stale build paths while preserving the exported array", () => {
    const prerender = ["/", "/profiles/old/model"];
    const serverBuild = { prerender };

    refreshPrerenderAllowlist(serverBuild, ["/", "/profiles/new/model"]);

    assert.equal(serverBuild.prerender, prerender);
    assert.deepEqual(prerender, ["/", "/profiles/new/model"]);
  });

  it("requires the server build to export a prerender path array", () => {
    assert.throws(() => refreshPrerenderAllowlist({}, ["/"]), {
      message: /does not export a prerender path array/u,
    });
  });
});

describe("buildRouteTree", () => {
  it("nests routes by parent, keeping index routes childless", () => {
    const tree = buildRouteTree({
      root: { id: "root", path: "" },
      layout: { id: "layout", parentId: "root" },
      home: { id: "home", parentId: "layout", index: true },
      profile: { id: "profile", parentId: "layout", path: "profiles/:manufacturer/:model" },
    });

    assert.equal(tree.length, 1);
    const [layout] = tree[0].children;
    assert.deepEqual(
      layout.children.map((route) => route.id),
      ["home", "profile"],
    );
    assert.equal(layout.children[0].index, true);
    assert.ok(!("children" in layout.children[0]));
  });
});

describe("dataPath", () => {
  it("appends .data to a route path", () => {
    assert.equal(dataPath("/manufacturers/signify"), "/manufacturers/signify.data");
  });

  it("uses the index marker for a path that already ends in a slash", () => {
    assert.equal(dataPath("/"), "/_.data");
  });
});

describe("renderPath", () => {
  it("writes the feed as XML at the resource path", async () => {
    const path = "/whats-new/rss.xml";
    const { handler, requests } = recordingHandler(
      (request) => new Response(request.url.endsWith(".data") ? "loader" : "<rss/>"),
    );
    const files = await renderPath(handler, path, { withData: true });
    assert.equal(requests.at(-1).url, "http://localhost" + path);
    assert.deepEqual(files, [
      { path: path + ".data", contents: "loader" },
      { path, contents: "<rss/>" },
    ]);
  });

  it("fetches the loader data first and hands it to the document render", async () => {
    const { handler, requests } = recordingHandler((request) =>
      request.url.endsWith(".data") ? new Response('{"loaded":true}') : html(),
    );

    const files = await renderPath(handler, "/manufacturers/signify", { withData: true });

    assert.deepEqual(
      requests.map((request) => new URL(request.url).pathname),
      ["/manufacturers/signify.data", "/manufacturers/signify/"],
    );
    assert.equal(
      requests[1].headers.get("X-React-Router-Prerender-Data"),
      encodeURI('{"loaded":true}'),
    );
    assert.deepEqual(
      files.map((file) => file.path),
      ["/manufacturers/signify.data", "/manufacturers/signify/index.html"],
    );
  });

  it("skips the data request for a route without a loader", async () => {
    const { handler, requests } = recordingHandler(() => html());

    const files = await renderPath(handler, "/statistics", { withData: false });

    assert.deepEqual(
      requests.map((request) => new URL(request.url).pathname),
      ["/statistics/"],
    );
    assert.equal(requests[0].headers.has("X-React-Router-Prerender-Data"), false);
    assert.deepEqual(
      files.map((file) => file.path),
      ["/statistics/index.html"],
    );
  });

  it("leaves out the data header when the payload is too large to carry", async () => {
    const oversized = JSON.stringify({ padding: "x".repeat(9000) });
    const { handler, requests } = recordingHandler((request) =>
      request.url.endsWith(".data") ? new Response(oversized) : html(),
    );

    await renderPath(handler, "/manufacturers/signify", { withData: true });

    assert.equal(requests[1].headers.has("X-React-Router-Prerender-Data"), false);
  });

  it("reports the path when the server build fails to render it", async () => {
    const { handler } = recordingHandler(() => new Response("boom", { status: 500 }));

    await assert.rejects(() => renderPath(handler, "/statistics", { withData: false }), {
      message: /Prerender \(html\): received HTTP 500 .* \/statistics/u,
    });
  });
});

describe("renderSpaFallback", () => {
  it("retains the SPA shell for parity with React Router build output", async () => {
    const { handler, requests } = recordingHandler(() =>
      html("<html>window.__reactRouterContext = {}</html>"),
    );

    const files = await renderSpaFallback(handler);

    assert.equal(requests[0].headers.get("X-React-Router-SPA-Mode"), "yes");
    assert.deepEqual(
      files.map((file) => file.path),
      ["/__spa-fallback.html"],
    );
  });

  it("refuses a fallback that cannot hydrate", async () => {
    const { handler } = recordingHandler(() => html("<html>no scripts here</html>"));

    await assert.rejects(() => renderSpaFallback(handler), { message: /cannot hydrate/u });
  });
});

describe("content refresh", () => {
  const serverBuild = (seedPrerenderLibrary, render) => ({
    entry: { module: { seedPrerenderLibrary, default: render } },
    prerender: [],
    routes: { root: { id: "root", path: "*", module: { default: () => null } } },
    routeDiscovery: { mode: "initial" },
    future: {},
  });

  it("uses one library snapshot and completes the documents before starting social cards", async (t) => {
    const outDir = await mkdtemp(join(tmpdir(), "powercalc-refresh-"));
    t.after(() => rm(outDir, { recursive: true, force: true }));
    let requests = 0;
    const api = createServer((_request, response) => {
      response.writeHead(++requests === 1 ? 200 : 503);
      response.end(JSON.stringify(library));
    });
    await new Promise((resolve) => api.listen(0, "127.0.0.1", resolve));
    t.after(() => api.close());
    let snapshot;
    const files = [];
    const log = [];
    const count = await prerender({
      serverBuild: serverBuild(
        (data) => {
          snapshot = data;
        },
        () => {
          assert.deepEqual(snapshot, library);
          return html("window.__reactRouterContext = {}");
        },
      ),
      outDir,
      apiUrl: `http://127.0.0.1:${api.address().port}/library/full?secret=hidden`,
      sitemap: {
        outputPath: join(outDir, "sitemap.xml"),
        redirectsOutputPath: join(outDir, "redirects.conf"),
      },
      onFile: (path) => files.push(path),
      log: (message) => log.push(message),
    });
    assert.equal(requests, 1);
    assert.equal(count, collectPrerenderPaths(library).length);
    assert.match(await readFile(join(outDir, "sitemap.xml"), "utf8"), /profiles\/signify\/lct010/);
    assert.equal(files.at(-2), join(outDir, "__spa-fallback.html"));
    assert.match(files.at(-1), /lct010\.png$/);
    const output = log.join("\n");
    assert.match(output, /API .*\/library\/full 200 in \d+ ms/);
    assert.doesNotMatch(output, /secret|hidden/);
    assert.match(output, /Render \/ completed in \d+ ms/);
    assert.match(output, /Documents .*completed[\s\S]*Social cards completed/);
  });

  it("logs the failed path and skips social cards on a failed render", async () => {
    const log = [];
    const build = serverBuild(
      () => {},
      () => new Response(null, { status: 500 }),
    );
    await assert.rejects(
      prerender({
        serverBuild: build,
        apiUrl: "data:application/json," + encodeURIComponent(JSON.stringify(library)),
        log: (message) => log.push(message),
      }),
      /HTTP 500/,
    );
    assert.match(log.join("\n"), /Render \/ failed in \d+ ms/);
    assert.ok(log.every((line) => !line.includes("Social cards")));
  });
});
