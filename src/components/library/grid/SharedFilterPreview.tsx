import { FACET_LABELS } from "../../../types/LibraryFilters";
import type { PowerProfile } from "../../../types/PowerProfile";
import { facetValueLabel } from "../../../utils/facetValueLabel";
import { profilePath } from "../../../utils/urlSlugs.mjs";

// A small first page for the largest brands and device types, in the same API
// order as an unsorted catalogue. Bound the extra HTML as the library grows.
const previews = (profiles: PowerProfile[], key: "manufacturer" | "deviceType", limit: number) => {
  const groups = new Map<string, PowerProfile[]>();
  for (const profile of profiles) {
    const value = key === "manufacturer" ? profile.manufacturer.fullName : profile.deviceType;
    if (!value) continue;
    const group = groups.get(value) ?? [];
    group.push(profile);
    groups.set(value, group);
  }
  return [...groups]
    .sort((a, b) => b[1].length - a[1].length)
    .slice(0, limit)
    .map(([value, rows]) => (
      <div key={value} data-filter={key} data-value={value} hidden suppressHydrationWarning>
        <span>
          {FACET_LABELS[key]}: {facetValueLabel(key, value)}
        </span>
        {rows.slice(0, 3).map((row) => {
          const path = profilePath(row.manufacturer.dirName, row.modelId);
          return (
            <a key={path} href={path}>
              {row.manufacturer.fullName}
              <strong>{row.modelId}</strong>
              {row.name}
              {row.aliases.length > 0 && <small>{row.aliases.slice(0, 2).join(" · ")}</small>}
            </a>
          );
        })}
      </div>
    ));
};

// A second filter, search term, sort or page could change the first three results.
// Only reveal a preview for a single matching filter. Never interpolate query text into HTML.
const revealPreview = `{
  const params = new URLSearchParams(location.search);
  if (params.size === 1) {
    for (const group of document.currentScript.parentElement.querySelectorAll("[data-filter]")) {
      if (params.get(group.dataset.filter) === group.dataset.value) group.hidden = false;
    }
  }
}`;

export const SharedFilterPreview = ({ profiles }: { profiles: PowerProfile[] }) => (
  <>
    <style>{`
      .pending-results [data-filter] { text-align:left; overflow-wrap:anywhere }
      .pending-results span {
        display:inline-block; padding:0 6px; margin:0 16px 8px; border-radius:12px;
        background:var(--mui-palette-action-selected); font-size:13px; line-height:24px
      }
      .pending-results a {
        display:block; padding:12px 48px 12px 52px; line-height:20px;
        border-bottom:1px solid var(--mui-palette-divider);
        color:inherit; font-size:14px; text-decoration:none
      }
      .pending-results strong { display:block; line-height:24px; color:var(--mui-palette-primary-main) }
      .pending-results small {
        display:block; line-height:24px; margin-top:5px; font-size:13px;
        overflow:hidden; white-space:nowrap; text-overflow:ellipsis
      }
      .pending-results a:hover { background:var(--mui-palette-action-hover) }
    `}</style>
    {previews(profiles, "manufacturer", 8)}
    {previews(profiles, "deviceType", 4)}
    <script dangerouslySetInnerHTML={{ __html: revealPreview }} />
  </>
);
