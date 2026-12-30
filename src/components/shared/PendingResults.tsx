import { useLayoutEffect, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router";

import { useHydrated } from "../../hooks/useHydratedSearchParams";

// A query and its unfiltered page share one HTML file. Run before parsing the first
// result so a slow download never paints the default list in place of a shared search.
// Only static filter names go into the markup. Query text is assigned as an input value.
const prepareResults = `{
  const params = new URLSearchParams(location.search);
  const keys = document.currentScript.dataset.filters.split(" ");
  if (keys.some(key => params.has(key))) {
    const root = document.documentElement;
    root.dataset.filtering = "";
    const field = document.querySelector("input[name=q]:not(form input)");
    if (field && !field.value) field.value = params.get("q") || "";
    setTimeout(() => delete root.dataset.filtering, 15000);
  }
}`;

// Place immediately before the result list. Reveal the list and any sections that
// follow it in the same frame so short results cannot pull the footer into view.
export const PendingResults = ({
  filters,
  children,
}: {
  filters: string;
  children?: ReactNode;
}) => {
  const hydrated = useHydrated();
  const { search, hash, state } = useLocation();
  const navigate = useNavigate();
  useLayoutEffect(() => {
    if (hydrated) {
      delete document.documentElement.dataset.filtering;
      return;
    }

    // Read the live field in the hydration commit. Even after scripts have loaded,
    // React may have been waiting for the catalogue while the visitor kept typing.
    const input = document.querySelector<HTMLInputElement>("input[name=q]:not(form input)");
    const params = new URLSearchParams(search);
    if (!input || input.value === (params.get("q") ?? "")) return;
    if (input.value) params.set("q", input.value);
    else params.delete("q");
    params.delete("page");
    params.delete("show");
    void navigate(
      { search: params.toString(), hash },
      { replace: true, preventScrollReset: true, state },
    );
  }, [hydrated, search, hash, state, navigate]);

  if (hydrated) return null;

  return (
    <>
      <style>{`
        .pending-results { display:none }
        [data-filtering] .pending-results {
          display:block; grid-area:2/2; min-width:0; overflow:auto;
          color:var(--mui-palette-text-secondary); text-align:center
        }
        [data-filtering] .pending-results ~ *,
        [data-filtering] section:has(> .pending-results) ~ *,
        [data-filtering] main ~ footer { display:none !important }
        @media(max-width:899px) { [data-filtering] footer { display:none !important } }
        [data-filtering] .pending-count { visibility:hidden }
      `}</style>
      <script data-filters={filters} dangerouslySetInnerHTML={{ __html: prepareResults }} />
      <div className="pending-results">
        {children}
        <p role="status">Loading results…</p>
      </div>
    </>
  );
};
