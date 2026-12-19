import { PAGE_SIZE, sortOptions, visibilityOptions, type DashboardBrowse } from "./dashboard";
import { esc } from "./ui-esc";

function options(labels: Record<string, string>, selected: string): string {
  return Object.entries(labels)
    .map(([value, label]) => `<option value="${value}"${value === selected ? " selected" : ""}>${label}</option>`)
    .join("");
}

export function artifactToolbar({ q, visibility, sort, page, matches }: DashboardBrowse): string {
  const offset = (page - 1) * PAGE_SIZE;
  const summary = matches ? `${offset + 1}–${Math.min(offset + PAGE_SIZE, matches)} of ${matches}` : "0 results";
  const changed = q || visibility !== "all" || sort !== "newest";
  return `<form role="search" aria-label="Artifacts" class="artifact-filters" action="/dashboard" method="get">
    <label>Search<input type="search" name="q" value="${esc(q)}" maxlength="200" placeholder="Title or filename"></label>
    <label>Visibility<select name="visibility">${options(visibilityOptions, visibility)}</select></label>
    <label>Sort by<select name="sort">${options(sortOptions, sort)}</select></label>
    <button class="btn btn-primary" type="submit">Apply</button>
  </form>
  <div class="artifact-summary"><span>${summary}</span>${changed ? '<a href="/dashboard">Reset filters</a>' : ""}</div>`;
}

export function artifactPagination({ q, visibility, sort, page, matches }: DashboardBrowse): string {
  const pages = Math.ceil(matches / PAGE_SIZE);
  if (pages < 2) return "";
  function link(n: number, rel: string, label: string) {
    const params = new URLSearchParams({ q, visibility, sort, page: String(n) });
    return `<a class="btn btn-ghost" rel="${rel}" href="/dashboard?${esc(params.toString())}">${label}</a>`;
  }
  return `<nav class="artifact-pages" aria-label="Artifact pages">
    ${page > 1 ? link(page - 1, "prev", "Previous") : ""}
    <span>Page ${page} of ${pages}</span>
    ${page < pages ? link(page + 1, "next", "Next") : ""}
  </nav>`;
}
