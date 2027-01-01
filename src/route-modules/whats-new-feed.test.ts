import { expect, it } from "vitest";

import type { LibraryChangesPage } from "../api/library.api";

import { renderFeed } from "./whats-new-feed";

const parse = (page: LibraryChangesPage) => {
  const document = new DOMParser().parseFromString(renderFeed(page), "application/xml");
  expect(document.querySelector("parsererror")).toBeNull();
  return document;
};

it("publishes valid RSS even when no new profiles have been reported", () => {
  const doc = parse({ items: [], next_cursor: null });
  expect(doc.querySelector("channel > title")?.textContent).toBe("Powercalc profile updates");
  expect(doc.querySelector("item")).toBeNull();
});

it("keeps names as text in both XML and HTML and ignores invalid PR links and dates", () => {
  const doc = parse({
    items: [
      {
        id: "github-pr:23",
        occurred_at: "invalid",
        summary: "New light",
        source: {
          repository: "repo",
          branch: "main",
          pull_request_number: 23,
          pull_request_url: "https://example.org/pull/23",
        },
        authors: [{ name: '<img src="a">' }],
        changes: [
          {
            type: "profile_added",
            profile: {
              manufacturer: { dir_name: "acme", full_name: "A & B" },
              id: "Lamp <1>\u0001",
            },
            changed_fields: [],
          },
        ],
      },
    ],
    next_cursor: null,
  });
  const item = doc.querySelector("item")!;
  expect(item.querySelector("title")?.textContent).toBe("New profile · A & B Lamp <1>");
  expect(item.querySelector("pubDate")).toBeNull();
  const description = new DOMParser().parseFromString(
    item.querySelector("description")!.textContent!,
    "text/html",
  );
  expect(description.querySelector("img")).toBeNull();
  expect(description.querySelectorAll("a")).toHaveLength(1);
  expect(description.querySelector("a")?.textContent).toBe("A & B Lamp <1>");
});
