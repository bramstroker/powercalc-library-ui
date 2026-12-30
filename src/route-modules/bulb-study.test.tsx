import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, expect, it } from "vitest";

import { studies } from "../config/research.mjs";
import { SITE_URL } from "../config/site";

import BulbStudy, { meta } from "./bulb-study";

afterEach(cleanup);

it("publishes the article, source profiles and CSV under a single canonical address", () => {
  const { container } = render(
    <MemoryRouter>
      <BulbStudy />
    </MemoryRouter>,
  );
  const url = SITE_URL + studies.bulbs.path;
  expect(meta({} as never)).toContainEqual({ tagName: "link", rel: "canonical", href: url });
  const graph = JSON.parse(
    container.querySelector('script[type="application/ld+json"]')!.textContent!,
  )["@graph"];
  const download = screen.getByRole("link", { name: /Download the data/ });
  expect(graph).toMatchObject([
    { "@type": "BreadcrumbList" },
    { "@type": "Article", mainEntityOfPage: url, about: { "@id": url + "#data" } },
    {
      "@type": "Dataset",
      "@id": url + "#data",
      license: "https://creativecommons.org/licenses/by/4.0/",
      creditText: "Powercalc and its contributors",
      distribution: {
        encodingFormat: "text/csv",
        contentUrl: new URL(download.getAttribute("href")!, SITE_URL).href,
      },
    },
  ]);
  expect(screen.getByRole("link", { name: "rated and measured bulb wattage" })).toHaveAttribute(
    "href",
    studies.ratings.path,
  );
  const links = within(screen.getByRole("table")).getAllByRole("link");
  expect(links).toHaveLength(5);
  for (const link of links) expect(link.getAttribute("href")).toMatch(/^\/profiles\//u);
});

it("recomputes the visible counts when the duration changes", () => {
  render(
    <MemoryRouter>
      <BulbStudy />
    </MemoryRouter>,
  );
  const slider = screen.getByRole("slider", { name: "Minutes lit per day" });
  const figure = screen.getByRole("figure");
  expect(figure).toHaveTextContent("More in standby80");
  fireEvent.change(slider, { target: { value: "15" } });
  expect(figure).toHaveTextContent("More in standby192");
  expect(figure).toHaveTextContent("Equal0");
  expect(figure).toHaveTextContent("More while lit7");
});
