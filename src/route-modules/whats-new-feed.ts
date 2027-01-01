import type { LoaderFunctionArgs } from "react-router";

import type { LibraryChangesPage } from "../api/library.api";
import { SITE_URL, WHATS_NEW_FEED } from "../config/site";
import { loadChanges } from "../loaders/changes";
import { safeGithubPullRequestUrl } from "../utils/externalUrls";
import { profilePath } from "../utils/urlSlugs.mjs";
import { visibleChanges, type VisibleLibraryChange } from "../utils/visibleChanges";

const escapeXml = (text: string) =>
  text
    .replace(/[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");

const itemXml = (item: VisibleLibraryChange) => {
  const { changes, source } = item;
  const date = new Date(item.occurred_at);
  const links = changes.map(({ type, profile }) => {
    const label = profile.manufacturer.full_name + " " + profile.id;
    const url = SITE_URL + profilePath(profile.manufacturer.dir_name, profile.id);
    const action = type === "profile_added" ? "New profile" : "Measurements updated";
    return { label, url, action };
  });
  const first = links[0];
  const title = links.length === 1 ? first.action + " · " + first.label : item.summary;
  const url = safeGithubPullRequestUrl(source.pull_request_url);
  // RSS descriptions contain HTML. Escape each label for HTML before encoding the whole fragment as XML.
  const list = links
    .map((link) => `<li>${link.action} · <a href="${link.url}">${escapeXml(link.label)}</a></li>`)
    .join("");
  const authors = item.authors
    .map((author) => author.name || author.github)
    .filter(Boolean)
    .join(", ");
  const description =
    `<ul>${list}</ul>` +
    (authors ? `<p>Contributed by ${escapeXml(authors)}</p>` : "") +
    (url
      ? `<a href="${escapeXml(url)}">Pull request #${escapeXml(String(source.pull_request_number))}</a>`
      : "");
  return `<item>
      <guid isPermaLink="false">${escapeXml(item.id)}</guid>
      <title>${escapeXml(title)}</title>
      <link>${escapeXml(links.length === 1 ? first.url : (url ?? SITE_URL + "/whats-new"))}</link>
      ${Number.isFinite(date.getTime()) ? "<pubDate>" + date.toUTCString() + "</pubDate>" : ""}
      <description>${escapeXml(description)}</description>
    </item>`;
};

export const renderFeed = (page: LibraryChangesPage) => `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Powercalc profile updates</title>
    <link>${SITE_URL}/whats-new</link>
    <atom:link href="${SITE_URL + WHATS_NEW_FEED}" rel="self" type="application/rss+xml"/>
    <description>New device profiles and updated power measurements from the Powercalc community.</description>
    <language>en</language>
    <ttl>60</ttl>
    ${visibleChanges([page], "all").map(itemXml).join("\n    ")}
  </channel>
</rss>
`;

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const page = await loadChanges({ signal: request.signal });
  return new Response(renderFeed(page), {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
};
