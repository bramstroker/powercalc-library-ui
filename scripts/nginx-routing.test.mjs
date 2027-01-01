import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { copyFile, mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { comparisons } from "../src/config/comparisons.mjs";
import { studies } from "../src/config/research.mjs";
import { collectLegacyRedirects, renderNginxRedirectMap } from "./generate-sitemap.mjs";

const pages = [
  "compare",
  "compare/custom",
  "research",
  "statistics/growth",
  "statistics/coverage",
  "statistics/contributions",
  "statistics/activity",
  "statistics/review-34008375ce2a4689",
  "developers",
  "whats-new",
  ...Object.values(studies).map(({ path }) => path.slice(1)),
  ...Object.keys(comparisons).map((group) => "compare/" + group),
];
const nginx = process.env.NGINX_BIN ?? "nginx";
const available = spawnSync(nginx, ["-v"]).status === 0;

// Manufacturer, current model ID, canonical slug and historic Tuya paths seen by Google.
const tuyaMoves = [
  [
    "antela",
    "ANTELA-9W-RGB+CCT",
    "antela/antela-9w-rgb-cct",
    ["ANTELA-9W-RGB+CCT", "ANTELA-9W-RGB%2BCCT", "ANTELA-9W-RGB%20CCT", "antela-9w-rgb-cct"],
  ],
  ["ewelink", "EZ-E14", "ewelink/ez-e14", ["CK-BL702-AL-01", "ck-bl702-al-01"]],
  ["forever light", "FLSP10A", "forever-light/flsp10a", ["FLSP10A", "flsp10a"]],
  ["hifree", "T21", "hifree/t21", ["8jz6rasdn7xct1oq"]],
  ["kobi", "KAGS14RGBCTW", "kobi/kags14rgbctw", ["KAGS14RGBCTW", "kags14rgbctw"]],
  ["lsc", "3004154", "lsc/3004154", ["CS3S", "cs3s"]],
  [
    "sunco",
    "G25_S-5W-27K_5K-1PK",
    "sunco/g25-s-5w-27k-5k-1pk",
    ["SUNCO-5W_I2C_RGBCW", "sunco-5w-i2c-rgbcw"],
  ],
  ["sylstar", "SL-CL-24", "sylstar/sl-cl-24", ["sys-c24w-cw"]],
  ["treatlife", "SL20", "treatlife/sl20", ["SL20", "sl20"]],
];

test(
  "Nginx serves canonical HTML, redirects legacy IDs and returns real 404s",
  { skip: !available && "Install nginx to run the HTTP routing integration test" },
  async () => {
    const directory = await mkdtemp(join(tmpdir(), "powercalc-nginx-"));
    let server;
    let stopped;
    try {
      const portServer = createServer();
      portServer.listen(0, "127.0.0.1");
      await once(portServer, "listening");
      const port = portServer.address().port;
      await new Promise((resolve) => portServer.close(resolve));
      const root = join(directory, "html");
      const retained = join(directory, "retained");
      await mkdir(join(root, "assets"), { recursive: true });
      await mkdir(join(retained, "assets"), { recursive: true });
      await writeFile(join(root, "assets/current-12345678.js"), "current");
      await writeFile(join(retained, "assets/current-12345678.js"), "shadow");
      await writeFile(join(retained, "assets/previous-12345678.js"), "previous");
      for (const [, id, target] of tuyaMoves) {
        await mkdir(join(root, "profiles", target), { recursive: true });
        await writeFile(join(root, "profiles", target, "index.html"), id);
      }
      const canonical = "/profiles/shelly/snpl-00112eu";
      await mkdir(join(root, canonical), { recursive: true });
      await writeFile(join(root, canonical, "index.html"), "<h1>Shelly Plus Plug S</h1>");
      const llms = await readFile(new URL("../public/llms.txt", import.meta.url), "utf8");
      await writeFile(join(root, "llms.txt"), llms);
      await copyFile(new URL("../public/robots.txt", import.meta.url), join(root, "robots.txt"));
      await writeFile(join(root, "index.html"), "Home");
      await mkdir(join(root, ".well-known"));
      const catalogPath = "/.well-known/api-catalog";
      await copyFile(new URL("../public" + catalogPath, import.meta.url), join(root, catalogPath));
      await mkdir(join(root, "datasets"));
      await writeFile(join(root, "datasets/example.csv"), "model,watts");
      await mkdir(join(root, "integrations"));
      await writeFile(join(root, "integrations/zigbee2mqtt.json"), "{}");
      for (const name of pages) {
        await mkdir(join(root, name), { recursive: true });
        await writeFile(join(root, name, "index.html"), name);
      }
      await writeFile(join(root, "whats-new/rss.xml"), "<rss/>");
      await writeFile(join(root, "__spa-fallback.html"), "Loading Powercalc library…");
      await writeFile(
        join(root, "404.html"),
        await readFile(new URL("../etc/404.html", import.meta.url)),
      );
      const mapPath = join(directory, "redirects.conf");
      await writeFile(
        mapPath,
        renderNginxRedirectMap(
          collectLegacyRedirects({
            manufacturers: [
              ...tuyaMoves.map(([dir_name, id]) => ({ dir_name, models: [{ id }] })),
              {
                dir_name: "shelly",
                models: [{ id: "SNPL-00112EU", legacy_ids: ["Shelly Plus Plug S"] }],
              },
            ],
          }),
        ),
      );
      const securityPath = new URL("../etc/security-headers.conf", import.meta.url).pathname;
      const siteConfig = (await readFile(new URL("../etc/nginx.conf", import.meta.url), "utf8"))
        .replace("listen 80;", `listen 127.0.0.1:${port};`)
        .replaceAll("/usr/share/nginx/html", root)
        .replaceAll("/srv/retained", retained)
        .replaceAll("/etc/nginx/security-headers.conf", securityPath);
      const config = join(directory, "nginx.conf");
      await writeFile(
        config,
        `pid ${directory}/nginx.pid;\nerror_log ${directory}/error.log;\nevents {}\nhttp { types { application/javascript js; } access_log off; include ${mapPath}; ${siteConfig} }`,
      );
      const args = ["-p", directory, "-c", config];
      const validation = spawnSync(nginx, [...args, "-t"], { encoding: "utf8" });
      assert.equal(validation.status, 0, validation.stderr);
      server = spawn(nginx, [...args, "-g", "daemon off;"], { stdio: "ignore" });
      stopped = once(server, "exit");
      const base = `http://127.0.0.1:${port}`;
      let ready = false;
      for (let attempt = 0; attempt < 100; attempt++) {
        try {
          if ((await fetch(`${base}${canonical}`)).status === 200) {
            ready = true;
            break;
          }
        } catch {
          /* Wait for the local Nginx worker. */
        }
        await new Promise((resolve) => setTimeout(resolve, 20));
      }
      assert.ok(ready, "Nginx did not start");
      for (const name of ["current", "previous"]) {
        const response = await fetch(`${base}/assets/${name}-12345678.js`);
        assert.equal(response.status, 200);
        assert.match(response.headers.get("content-type"), /javascript/);
        assert.match(response.headers.get("cache-control"), /immutable/);
        assert.equal(await response.text(), name);
      }
      for (const file of [
        "unknown.js",
        "avatars/unknown.webp",
        "social-cards/unknown.png",
        "brand/unknown.png",
        "flags/unknown.svg",
      ]) {
        const response = await fetch(`${base}/assets/${file}`);
        assert.equal(response.status, 404, file);
        assert.equal(response.headers.get("cache-control"), "no-store");
        assert.equal(response.headers.get("cloudflare-cdn-cache-control"), "no-store");
        assert.equal(response.headers.get("x-content-type-options"), "nosniff");
      }
      for (const [, id, target, variants] of tuyaMoves) {
        for (const variant of variants) {
          for (const suffix of ["", "/", "/index.html"]) {
            const url = `${base}/profiles/tuya/${variant}${suffix}?tab=json`;
            const response = await fetch(url, { redirect: "manual" });
            assert.equal(response.status, 301, url);
            assert.equal(response.headers.get("location"), `/profiles/${target}?tab=json`, url);
          }
        }
        const page = await fetch(`${base}/profiles/${target}`, { redirect: "manual" });
        assert.equal(page.status, 200, target);
        assert.equal(await page.text(), id);
      }
      const robots = await fetch(`${base}/robots.txt`, { redirect: "manual" });
      assert.equal(robots.status, 200);
      assert.match(robots.headers.get("content-type"), /^text\/plain/);
      const rules = await robots.text();
      const signal = "Content-Signal: search=yes, ai-input=yes";
      const groups = rules.split(/\n\n/);
      for (const agent of ["*", "ClaudeBot", "Claude-SearchBot", "GPTBot", "OAI-SearchBot"]) {
        const group = groups.find((block) => block.includes("User-agent: " + agent));
        assert.ok(group?.split("\n").includes(signal), agent);
      }
      assert.ok(rules.includes("Disallow: /assets/\n"));
      assert.ok(rules.includes("Sitemap: https://library.powercalc.nl/sitemap.xml"));
      const guide = await fetch(`${base}/llms.txt`, { redirect: "manual" });
      assert.equal(guide.status, 200);
      assert.match(guide.headers.get("content-type"), /^text\/plain/);
      assert.equal(await guide.text(), llms);
      assert.ok(llms.includes("https://library.powercalc.nl/developers"));
      assert.ok(llms.includes("https://api.powercalc.nl/openapi.json"));
      const catalogUrl = "https://library.powercalc.nl" + catalogPath;
      const catalogLink = `<${catalogUrl}>; rel="api-catalog"; type="application/linkset+json"`;
      const homepage = await fetch(base, { redirect: "manual" });
      assert.equal(homepage.status, 200);
      assert.ok(homepage.headers.get("link").includes(catalogLink));
      const catalog = await fetch(base + catalogPath, { redirect: "manual" });
      assert.equal(catalog.status, 200);
      assert.equal(
        catalog.headers.get("content-type"),
        'application/linkset+json; profile="https://www.rfc-editor.org/info/rfc9727"',
      );
      assert.equal(catalog.headers.get("x-content-type-options"), "nosniff");
      const { linkset } = await catalog.json();
      const api = "https://api.powercalc.nl/";
      assert.equal(linkset.find(({ anchor }) => anchor === catalogUrl).item[0].href, api);
      const service = linkset.find(({ anchor }) => anchor === api);
      for (const [rel, href] of [
        ["service-desc", api + "openapi.json"],
        ["service-doc", "https://library.powercalc.nl/developers"],
      ]) {
        assert.ok(service[rel].some((link) => link.href === href));
        assert.ok(homepage.headers.get("link").includes(`<${href}>; rel="${rel}"`));
      }
      const head = await fetch(base + catalogPath, { method: "HEAD", redirect: "manual" });
      assert.equal(head.status, 200);
      assert.ok(head.headers.get("link").includes(catalogLink));
      await rm(join(root, catalogPath));
      assert.equal((await fetch(base + catalogPath)).status, 404);
      const feed = await fetch(base + "/whats-new/rss.xml");
      assert.match(feed.headers.get("content-type"), /^application\/rss\+xml/);
      assert.equal(await feed.text(), "<rss/>");
      const csv = await fetch(`${base}/datasets/example.csv`);
      assert.equal(csv.status, 200);
      assert.match(csv.headers.get("content-type"), /^text\/csv/);
      assert.equal(
        csv.headers.get("link"),
        '<https://creativecommons.org/licenses/by/4.0/>; rel="license"; title="CC BY 4.0"',
      );
      assert.equal(await csv.text(), "model,watts");
      const profiles = await fetch(`${base}/integrations/zigbee2mqtt.json`);
      assert.equal(profiles.status, 200);
      assert.match(profiles.headers.get("content-type"), /application\/json/);
      assert.deepEqual(await profiles.json(), {});
      for (const name of pages) {
        const response = await fetch(`${base}/${name}`, { redirect: "manual" });
        assert.equal(response.status, 200);
        assert.equal(await response.text(), name);
      }
      for (const suffix of ["", "/", "/index.html"]) {
        const response = await fetch(`${base}${canonical}${suffix}`, { redirect: "manual" });
        assert.equal(response.status, suffix ? 301 : 200, `${canonical}${suffix}`);
        if (suffix) assert.equal(response.headers.get("location"), canonical);
        assert.match(
          await (await fetch(`${base}${canonical}${suffix}`)).text(),
          /Shelly Plus Plug S/,
        );
      }
      for (const path of [
        "/profiles/shelly/shelly-plus-plug-s",
        "/profiles/shelly/Shelly%20Plus%20Plug%20S",
        "/profiles/shelly/SNPL-00112EU",
      ]) {
        for (const suffix of ["", "/", "/index.html"]) {
          const response = await fetch(`${base}${path}${suffix}?tab=json`, { redirect: "manual" });
          assert.equal(response.status, 301, `${path}${suffix}`);
          assert.equal(response.headers.get("location"), `${canonical}?tab=json`);
        }
      }
      for (const path of [
        "/profiles/unknown/model",
        "/integrations/unknown.json",
        "/assets/smart-plugs-2026-12-Ceh-Pi3J.csv",
        "/datasets/unknown.csv",
        "/manufacturers/unknown",
        "/compare/unknown",
        "/research/unknown",
        "/contributors/unknown",
        "/device-types/unknown",
        "/profiles/unknown/model.data",
        "/__spa-fallback.html",
        "/.redirects.json",
      ]) {
        const response = await fetch(`${base}${path}`, { redirect: "manual" });
        assert.equal(response.status, 404, path);
        const body = await response.text();
        assert.ok(!body.includes("Loading Powercalc"));
        if (path === "/profiles/unknown/model") {
          assert.match(body, /<h1>Page not found<\/h1>/);
          assert.match(body, /name="q"/);
          assert.match(body, /href="\/contribute"/);
          assert.match(response.headers.get("content-type"), /text\/html/);
        }
        if (path.endsWith(".data")) assert.ok(!body.includes('name="q"'));
      }
      // Publishing a new page and reloading redirects makes both URLs available without a rebuild.
      const next = "/profiles/shelly/new-model";
      await mkdir(join(root, next), { recursive: true });
      await writeFile(join(root, next, "index.html"), "New profile");
      await writeFile(
        mapPath,
        renderNginxRedirectMap([{ from: "/profiles/shelly/previous-model", to: next }]),
      );
      const reload = spawnSync(nginx, [...args, "-s", "reload"], { encoding: "utf8" });
      assert.equal(reload.status, 0, reload.stderr);
      let redirected = false;
      for (let attempt = 0; attempt < 100; attempt++) {
        const response = await fetch(`${base}/profiles/shelly/previous-model`, {
          redirect: "manual",
          headers: { Connection: "close" },
        });
        if (response.status === 301) {
          assert.equal(response.headers.get("location"), next);
          redirected = true;
          break;
        }
        await new Promise((resolve) => setTimeout(resolve, 20));
      }
      assert.ok(redirected, "Refreshed redirects were not activated");
      assert.equal((await fetch(`${base}${next}`)).status, 200);
      await rm(join(root, next, "index.html"));
      assert.equal((await fetch(`${base}${next}`)).status, 404);
    } finally {
      if (server && server.exitCode === null) {
        server.kill("SIGQUIT");
        await stopped;
      }
      await rm(directory, { recursive: true, force: true });
    }
  },
);
