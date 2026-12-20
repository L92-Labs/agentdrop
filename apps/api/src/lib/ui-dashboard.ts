import { PAGE_SIZE, sortOptions, visibilityOptions, type DashboardBrowse } from "./dashboard";
import { icon } from "./workspace-art";
import { esc } from "./ui-esc";

function options(labels: Record<string, string>, selected: string): string {
  return Object.entries(labels)
    .map(([value, label]) => `<option value="${value}"${value === selected ? " selected" : ""}>${label}</option>`)
    .join("");
}

export function artifactToolbar({ q, visibility, sort, page, matches, tags = [], availableTags = [] }: DashboardBrowse): string {
  const offset = (page - 1) * PAGE_SIZE;
  const summary = matches ? `${offset + 1}–${Math.min(offset + PAGE_SIZE, matches)} of ${matches}` : "0 results";
  const changed = tags.length || q || visibility !== "all" || sort !== "newest";
  return `<form role="search" aria-label="Artifacts" class="artifact-filters tool" action="/dashboard" method="get">
    <label class="input">${icon("search")}<input type="search" aria-label="Search artifacts" name="q" value="${esc(q)}" maxlength="200" placeholder="Title or filename"></label>
    <select aria-label="Visibility" name="visibility">${options(visibilityOptions, visibility)}</select>
    <select aria-label="Sort by" name="sort">${options(sortOptions, sort)}</select>
    ${availableTags.length ? `<details class="tag-picker"><summary>Tags${tags.length ? " ("+tags.length+")" : ""} ▾</summary>
      <fieldset><legend>Match all selected tags</legend>${availableTags.map(tag => `<label><input type="checkbox" name="tag" value="${esc(tag)}"${tags.includes(tag) ? " checked" : ""}> ${esc(tag)}</label>`).join("")}</fieldset></details>` : ""}
    <button class="btn btn-primary" type="submit">Apply</button>
  </form>
  <div class="artifact-summary"><span>${summary}</span>${tags.map(tag => `<span class="badge">${esc(tag)}</span>`).join("")}${changed ? '<a href="/dashboard">Reset filters</a>' : ""}</div>`;
}

export function artifactPagination({ q, visibility, sort, page, matches, tags = [] }: DashboardBrowse): string {
  const pages = Math.ceil(matches / PAGE_SIZE);
  if (pages < 2) return "";
  function link(n: number, rel: string, label: string) {
    const params = new URLSearchParams({ q, visibility, sort, page: String(n) });
    for (const tag of tags) params.append("tag", tag);
    return `<a class="btn btn-ghost" rel="${rel}" href="/dashboard?${esc(params.toString())}">${label}</a>`;
  }
  return `<nav class="pages" aria-label="Artifact pages">
    ${page > 1 ? link(page - 1, "prev", "Previous") : ""}
    <span>Page ${page} of ${pages}</span>
    ${page < pages ? link(page + 1, "next", "Next") : ""}
  </nav>`;
}
