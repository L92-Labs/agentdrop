import { translator, type Language } from "./i18n";
import { PAGE_SIZE, sortOptions, visibilityOptions, type DashboardBrowse } from "./dashboard";
import { icon } from "./workspace-art";
import { esc } from "./ui-esc";

function options(labels: Record<string, string>, selected: string, lang: Language): string {
  const tr = translator(lang);
  return Object.entries(labels)
    .map(([value, label]) => `<option value="${value}"${value === selected ? " selected" : ""}>${tr(label)}</option>`)
    .join("");
}

export function artifactToolbar({ q, visibility, sort, page, matches, tags = [], availableTags = [] }: DashboardBrowse, lang: Language = "en"): string {
  const tr = translator(lang);
  const offset = (page - 1) * PAGE_SIZE;
  const summary = matches ? `${offset + 1}–${Math.min(offset + PAGE_SIZE, matches)} ${tr("of")} ${matches}` : tr("0 results");
  const changed = tags.length || q || visibility !== "all" || sort !== "newest";
  return `<form role="search" aria-label="${tr("Artifacts")}" class="artifact-filters tool" action="/dashboard" method="get">
    <label class="input">${icon("search")}<input type="search" aria-label="${tr("Search artifacts")}" name="q" value="${esc(q)}" maxlength="200" placeholder="${tr("Title or filename")}"></label>
    <select aria-label="${tr("Visibility")}" name="visibility">${options(visibilityOptions, visibility, lang)}</select>
    <select aria-label="${tr("Sort by")}" name="sort">${options(sortOptions, sort, lang)}</select>
    ${availableTags.length ? `<details class="tag-picker"><summary>${tr("Tags")}${tags.length ? " ("+tags.length+")" : ""} ▾</summary>
      <fieldset><legend>${tr("Match all selected tags")}</legend>${availableTags.map(tag => `<label><input type="checkbox" name="tag" value="${esc(tag)}"${tags.includes(tag) ? " checked" : ""}> ${esc(tag)}</label>`).join("")}</fieldset></details>` : ""}
    <button class="btn btn-primary" type="submit">${tr("Apply")}</button>
  </form>
  <div class="artifact-summary"><span>${summary}</span>${tags.map(tag => `<span class="badge">${esc(tag)}</span>`).join("")}${changed ? `<a href="/dashboard">${tr("Reset filters")}</a>` : ""}</div>`;
}

export function artifactPagination({ q, visibility, sort, page, matches, tags = [] }: DashboardBrowse, lang: Language = "en"): string {
  const tr = translator(lang);
  const pages = Math.ceil(matches / PAGE_SIZE);
  if (pages < 2) return "";
  function link(n: number, rel: string, label: string) {
    const params = new URLSearchParams({ q, visibility, sort, page: String(n) });
    for (const tag of tags) params.append("tag", tag);
    return `<a class="btn btn-ghost" rel="${rel}" href="/dashboard?${esc(params.toString())}">${tr(label)}</a>`;
  }
  return `<nav class="pages" aria-label="${tr("Artifact pages")}">
    ${page > 1 ? link(page - 1, "prev", "Previous") : ""}
    <span>${tr("Page")} ${page} ${tr("of")} ${pages}</span>
    ${page < pages ? link(page + 1, "next", "Next") : ""}
  </nav>`;
}
