import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { createServer } from "node:http";

import {
  library as smallLibrary,
  libraryChanges,
  modelJson,
  profileStats,
  sensors,
  summary,
} from "./fixtures/api.ts";

const library =
  process.env.PERFORMANCE_FIXTURE === "1"
    ? JSON.parse(
        readFileSync(new URL("./performance/fixtures/library.json", import.meta.url), "utf8"),
      )
    : smallLibrary;

const port = Number(process.env.E2E_API_PORT || 3101);

const sendJson = (response, body, status = 200) => {
  response.writeHead(status, {
    "access-control-allow-origin": "*",
    "cache-control": "no-store",
    "content-type": "application/json",
    "content-encoding": "gzip",
  });
  response.end(gzipSync(JSON.stringify(body)));
};

const server = createServer((request, response) => {
  if (!request.url) return sendJson(response, { error: "Missing URL" }, 400);
  if (request.method === "OPTIONS") {
    response.writeHead(204, {
      "access-control-allow-origin": "*",
      "access-control-allow-methods": "GET, OPTIONS",
    });
    return response.end();
  }

  const { pathname, searchParams } = new URL(request.url, `http://${request.headers.host}`);
  if (pathname === "/health") return sendJson(response, { ok: true });
  if (pathname === "/library/changes") return sendJson(response, libraryChanges);
  if (pathname === "/library" || pathname === "/library/full") return sendJson(response, library);
  if (pathname === "/analytics/profiles") return sendJson(response, profileStats);
  if (pathname === "/analytics/summary") return sendJson(response, summary);
  if (pathname === "/analytics/group-sizes")
    return sendJson(response, [
      { group_size: 1, count: 2 },
      { group_size: 2, count: 3 },
      { group_size: 5, count: 4 },
      { group_size: 51, count: 1 },
    ]);
  if (pathname === "/analytics/languages")
    return sendJson(response, [
      { language_code: "en", installation_count: 150, percentage: 3.91 },
      { language_code: "en-GB", installation_count: 20, percentage: 0.52 },
      { language_code: "nl", installation_count: 100, percentage: 2.6 },
    ]);
  if (pathname === "/analytics/configuration-stats")
    return sendJson(response, [
      {
        prop: "config_entry_count",
        installation_count: 3750,
        avg_value: 13.6,
        p50_value: 7,
        p90_value: 24,
        p95_value: 43.5,
      },
      {
        prop: "custom_profile_count",
        installation_count: 3600,
        avg_value: 0.01,
        p50_value: 0,
        p90_value: 0,
        p95_value: 0,
      },
    ]);
  if (pathname === "/analytics/flags")
    return sendJson(response, [
      {
        flag: "measure_app",
        true_installations: 960,
        false_installations: 2400,
        unknown_installations: 480,
        total_installations: 3840,
      },
    ]);
  if (pathname === "/analytics/repair-resolution") return sendJson(response, []);
  if (pathname === "/analytics/sensors") return sendJson(response, sensors);
  if (pathname === "/analytics/missing-profiles") return sendJson(response, []);
  if (pathname === "/analytics/timeseries") {
    const query = Object.fromEntries(searchParams);
    const points = [];
    for (
      const date = new Date(query.from);
      date <= new Date(query.to);
      date.setUTCDate(date.getUTCDate() + 1)
    ) {
      if (query.bucket === "month" && date.getUTCDate() !== 1) continue;
      if (query.bucket === "week" && date.getUTCDay() !== 1) continue;
      const day = date.getUTCDate();
      if (day !== 3)
        points.push({
          ts: date.toISOString().slice(0, 10),
          value: query.metric === "sensors" ? day - 10 : day,
        });
    }
    return sendJson(response, { query, series: [{ name: query.metric, points }] });
  }
  if (pathname === "/analytics/versions") {
    return sendJson(response, { ha_versions: [], powercalc_versions: [] });
  }
  if (pathname === "/analytics/countries") return sendJson(response, []);
  if (pathname === "/profile/ikea/E1746")
    return sendJson(response, { fixed_config: { power: 0.26 } });
  if (pathname === "/download/yeelight/YLDD04YL") {
    return sendJson(
      response,
      ["extension", "standard"].map((name) => ({
        path: name + "/hs.csv.gz",
        url:
          "https://raw.githubusercontent.com/bramstroker/homeassistant-powercalc/master/profile_library/yeelight/YLDD04YL/" +
          name +
          "/hs.csv.gz",
      })),
    );
  }
  if (pathname === "/profile/yeelight/YLDD04YL")
    return sendJson(response, { sub_profile_select: { default: "standard" } });
  if (pathname.startsWith("/profile/") && pathname.endsWith("/changes")) {
    const [, , manufacturer, model] = pathname.split("/").map(decodeURIComponent);
    const items = libraryChanges.items.flatMap((item) => {
      const changes = item.changes.filter(
        ({ profile }) => profile.manufacturer.dir_name === manufacturer && profile.id === model,
      );
      return changes.length ? [{ ...item, changes }] : [];
    });
    return sendJson(response, { items, next_cursor: null });
  }
  if (pathname.startsWith("/profile/")) return sendJson(response, modelJson);
  if (pathname.startsWith("/download/")) return sendJson(response, []);

  return sendJson(response, { error: "Fixture not found" }, 404);
});

server.listen(port, "127.0.0.1", () => {
  console.log(`Powercalc fixture API listening on http://127.0.0.1:${port}`);
});
