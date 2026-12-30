import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { expect, it } from "vitest";

import { API_BASE_URL } from "../config/api";
import { SITE_URL } from "../config/site";

import Developers from "./developers";

it("publishes the API and direct documentation links in the initial HTML", () => {
  const page = document.createElement("div");
  page.innerHTML = renderToStaticMarkup(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <Developers />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  expect(page.querySelectorAll("h1")).toHaveLength(1);
  expect(page.querySelector("#api-usage")?.textContent).toBe("Using the hosted API");
  const scripts = page.querySelectorAll('script[type="application/ld+json"]');
  expect(scripts).toHaveLength(1);
  const [breadcrumbs, api] = JSON.parse(scripts[0].textContent!)["@graph"];
  expect(breadcrumbs["@type"]).toBe("BreadcrumbList");
  expect(api).toMatchObject({
    "@type": "WebAPI",
    name: page.querySelector("h1")!.textContent,
    url: API_BASE_URL + "/",
    documentation: [
      SITE_URL + "/developers",
      API_BASE_URL + "/docs",
      API_BASE_URL + "/openapi.json",
    ],
    provider: { name: "Powercalc" },
  });
  const links = Array.from(page.querySelectorAll("a"), (link) => link.getAttribute("href"));
  expect(links).toEqual(
    expect.arrayContaining([
      API_BASE_URL + "/docs",
      API_BASE_URL + "/openapi.json",
      API_BASE_URL + "/.well-known/api-catalog",
      API_BASE_URL + "/library/full",
      "/research",
      "https://creativecommons.org/licenses/by/4.0/",
      "/about#license-heading",
      "/llms.txt",
      "/profiles/signify/lta004",
    ]),
  );
  expect(page.querySelector("pre code")?.textContent).toContain(
    API_BASE_URL + "/devices/search?q=LTA004",
  );
});
