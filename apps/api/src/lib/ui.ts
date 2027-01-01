import { languageFor, translator, sizeLabel } from "./i18n";
import { copy, type Language } from "./landing";
/** Server-rendered UI (Worker HTML pages). Branding comes from src/brand.ts. */

import type { Config } from "../config";
import type { Context } from "hono";
import type { AppContext } from "../middleware";
import { devicesPath, fontLink, pageFooter, pageHeader, workspacePage, type ChromeOptions } from "./workspace";
import { actionScript } from "./ui-actions";
import type { Limits } from "../limits";
import type { DashboardBrowse } from "./dashboard";
import { artifactPagination, artifactToolbar } from "./ui-dashboard";
import { BRAND } from "../brand";

import { setupPrompt } from "./skill";
import { formatExpiresIn } from "./expiry";
import { formatBytes } from "./device";
import { renderMarkdown } from "./markdown";

export { esc } from "./ui-esc";
import { esc } from "./ui-esc";

export { sharedStyles } from "./ui-css";
import { sharedStyles } from "./ui-css";

function formatMb(bytes: number): string {
  const mb = bytes / (1024 * 1024);
  return mb >= 1024 ? `${+(mb / 1024).toFixed(1)} GB` : `${+mb.toFixed(1)} MB`;
}

export interface PageOpts extends ChromeOptions {
  title: string;
  description?: string;
  body: string;
  narrow?: boolean;
  activeNav?: "home" | "dashboard" | "docs";
}

export function page(opts: PageOpts): string {
  return `<!DOCTYPE html>
<html lang="${opts.lang ?? "en"}">
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"/>
  <meta name="description" content="${esc(opts.description ?? (opts.lang && opts.lang !== "en" ? copy[opts.lang].lead : BRAND.description))}"/>
  <title>${esc(opts.title)} · ${esc(BRAND.name)}</title>
  ${fontLink}
  <style>${sharedStyles()}</style>
</head>
<body>
  <div class="shell">
    ${pageHeader(opts.activeNav === "home" ? "Home" : opts.activeNav === "docs" ? "API" : opts.activeNav === "dashboard" ? "Artifacts" : undefined, opts)}
    <main class="wrap" id="main" tabindex="-1">
      <div class="container${opts.narrow ? " container-narrow card" : ""}">
        ${opts.body}
      </div>
    </main>
    ${pageFooter(opts.lang)}
  </div>
  ${actionScript(opts.lang)}
</body>
</html>`;
}

export function mimeKind(
  mime: string,
): "image" | "video" | "audio" | "pdf" | "html" | "markdown" | "text" | "file" {
  if (mime.startsWith("image/")) return "image";
  if (mime.startsWith("video/")) return "video";
  if (mime.startsWith("audio/")) return "audio";
  if (mime === "application/pdf") return "pdf";
  if (mime === "text/html") return "html";
  if (mime === "text/markdown" || mime === "text/x-markdown") return "markdown";
  if (
    mime.startsWith("text/") ||
    mime === "application/json" ||
    mime === "application/xml" ||
    mime === "application/yaml" ||
    mime === "application/toml" ||
    mime === "application/x-ndjson" ||
    mime === "application/javascript"
  ) {
    return "text";
  }
  return "file";
}

export function mimeLabel(mime: string): string {
  const k = mimeKind(mime);
  const labels: Record<string, string> = {
    image: "img",
    video: "vid",
    audio: "aud",
    pdf: "pdf",
    html: "html",
    markdown: "md",
    text: "txt",
    file: "file",
  };
  return labels[k] ?? "file";
}

/** Extension for the file glyph: "build.tar.gz" -> "gz", "README" -> "file". */
export function fileExtLabel(filename: string): string {
  const ext = /\.([A-Za-z0-9]{1,4})$/.exec(filename);
  return ext ? ext[1] : "file";
}

/** `/a/:id` (+ optional `?s=`) → `/a/:id/render` with query preserved. */
export function htmlRenderUrl(viewUrl: string): string {
  try {
    const u = new URL(viewUrl);
    u.pathname = `${u.pathname.replace(/\/$/, "")}/render`;
    return u.toString();
  } catch {
    const q = viewUrl.indexOf("?");
    if (q === -1) return `${viewUrl.replace(/\/$/, "")}/render`;
    return `${viewUrl.slice(0, q).replace(/\/$/, "")}/render${viewUrl.slice(q)}`;
  }
}

export function visibilityBadge(v: string, lang: Language = "en"): string {
  const cls =
    v === "private" ? "badge-private" : v === "secret" ? "badge-private" : "badge-public";
  return `<span class="badge ${cls}">${esc(translator(lang)(v.charAt(0).toUpperCase() + v.slice(1)))}</span>`;
}

export function setupSection(baseUrl: string, enrollmentRequired = false, lang: Language = "en"): string {
  const t = copy[lang];
  const prompt = setupPrompt(baseUrl, enrollmentRequired, lang);
  return `
      <section id="setup" class="setup-section prompt-panel" aria-labelledby="setup-title">
        <p class="setup-kicker">${t.kicker}</p>
        <h2 id="setup-title" class="setup-title">${t.machine}</h2>
        <p class="setup-lead">${t.install}</p>
        <button class="btn btn-primary prompt-copy" type="button" onclick="copyText(document.getElementById('setup-prompt').textContent, '${t.copied}')">${t.copy}</button>
        <details class="prompt-details">
          <summary>${t.more}</summary>
          <pre class="prompt-text" id="setup-prompt" tabindex="0" role="region" aria-label="${t.prompt}">${esc(prompt)}</pre>
        </details>
      </section>`;
}

export function pageDemo(account?: ChromeOptions, lang: Language = "en"): string {
  const tr = translator(lang);
  const sample = renderMarkdown([
    "## " + tr("Release notes"),
    "",
    tr("The export is ready for review."),
    "",
    "- " + tr("Added a CSV export to the activity report."),
    "- " + tr("Confirmed that column names match the report."),
  ].join("\n"));

  return page({
    ...account, lang,
    title: tr("Sample share"),
    body: `
      <h1>${tr("Sample share")}</h1>
      <p class="lead">${tr("Preview a sample file and see what viewers see when a share expires. This demo runs in your browser.")}</p>
      <div class="card stack-top">
        <p>${tr("Sample file")} <strong>release-notes.md</strong></p>
        <div class="demo-controls">
          <label for="demo-expiry">${tr("Expires after")}</label>
          <select id="demo-expiry">
            <option>${tr("1 hour")}</option>
            <option selected>${tr("24 hours")}</option>
            <option>${tr("7 days")}</option>
          </select>
          <button class="btn btn-primary" id="demo-open" type="button" disabled>${tr("Preview share")}</button>
        </div>
        <noscript><p class="meta-note">${tr("Enable JavaScript to use the demo.")}</p></noscript>
      </div>

      <section class="demo-result stack-top" id="demo-preview" aria-labelledby="demo-filename" hidden>
        <div class="viewer-toolbar">
          <div class="viewer-title">
            <h2 id="demo-filename" tabindex="-1">release-notes.md</h2>
            <div class="badge-row">
              <span class="badge">Markdown</span>
              <span class="badge" id="demo-expiry-label"></span>
            </div>
          </div>
          <div class="viewer-actions">
            <button class="btn btn-ghost" id="demo-expire" type="button">${tr("Simulate expiry")}</button>
          </div>
        </div>
        <div class="viewer-stage viewer-stage-doc">${sample}</div>
      </section>

      <section class="card demo-result stack-top" id="demo-expired" aria-labelledby="demo-expired-title" hidden>
        <h2 id="demo-expired-title" tabindex="-1">${tr("Link expired")}</h2>
        <p class="meta-note">${tr("The sample file is no longer available in this preview.")}</p>
      </section>

      <script>
        (() => {
          const expiry = document.getElementById('demo-expiry');
          const open = document.getElementById('demo-open');
          const preview = document.getElementById('demo-preview');
          const expired = document.getElementById('demo-expired');
          const label = document.getElementById('demo-expiry-label');
          open.addEventListener('click', () => {
            label.textContent = ${JSON.stringify(tr("Expires in "))} + expiry.value;
            expired.hidden = true;
            preview.hidden = false;
            document.getElementById('demo-filename').focus();
          });
          document.getElementById('demo-expire').addEventListener('click', () => {
            preview.hidden = true;
            expired.hidden = false;
            document.getElementById('demo-expired-title').focus();
          });
          open.disabled = false;
        })();
      </script>
    `,
  });
}

export function pageLanding(baseUrl: string, limits: Limits, config?: Config, account?: ChromeOptions, lang: Language = "en"): string {
  const t = copy[lang];
  const [script, skill, mcp] = t.ways;
  const way = ([name, text]: string[], detail: string, wide = false) =>
    `<li class="path${wide ? " path-wide" : ""}"><h3 class="path-name">${name}</h3><p class="path-desc">${text}</p>${detail}</li>`;
  const withUnit = (value: string, unit: string) => lang === "zh-TW" ? `${unit} ${value}` : `${value} ${unit}`;
  const limitItems = [
    withUnit(sizeLabel(formatMb(limits.maxFileBytes), lang), t.per),
    withUnit(t.days(limits.retentionDays), t.defaultTime),
    ...(config?.accessEnabled ? [withUnit(t.days(limits.retentionDaysLinked), t.linked)] : []),
    `${t.maximum} ${t.days(limits.maxRetentionDays)}`,
  ];
  return page({
    ...account, lang,
    title: t.home,
    activeNav: "home",
    description: t.lead,
    body: `
      <noscript><p><a lang="en" href="/?lang=en">English</a> · <a lang="fr" href="/?lang=fr">Français</a> · <a lang="zh-TW" href="/?lang=zh-TW">繁體中文</a></p></noscript>
      <div class="hero-split">
        <div class="hero-copy">
          <h1>${esc(t.title)}${t.accent ? ` <em>${esc(t.accent)}</em>` : ""}</h1>
          <p class="lead">${esc(t.lead)}</p>
          ${config && !config.visibility.allowed.length ? `<p class="notice">${t.paused}</p>` : ""}
          <div class="hero-actions">
            ${account?.email ? `<a class="btn btn-primary" href="/dashboard">${t.open} →</a>` : `<a class="btn btn-primary" href="#setup">${t.setup}</a>`}
            <a class="btn btn-ghost" href="/demo">${t.demo}</a>
          </div>
        </div>
        ${setupSection(baseUrl, config?.enrollmentRequired, lang)}
      </div>
      <h2 class="section-title">${t.paths}</h2>
      <ul class="path-list">
        ${way(script, `
          <div class="terminal" tabindex="0" role="region" aria-label="${t.example}">
            <div class="terminal-label">HTTP API</div>
            <pre class="code"><span class="prompt">$ </span><span class="cmd">curl -X POST ${esc(baseUrl)}/api/v1/artifacts</span> \\
  -H <span class="cmd">"Authorization: Bearer dev_…"</span> \\
  -F <span class="cmd">"file=@screenshot.png"</span></pre>
          </div>`, true)}
        ${way(skill, `<a class="path-ref" href="${esc(baseUrl)}/skill.md">${esc(baseUrl)}/skill.md</a>`)}
        ${way(mcp, `<code class="path-ref">${esc(baseUrl)}/mcp</code>`)}
      </ul>
      <h2 class="section-title">${t.how}</h2>
      <ol class="spec-list">${t.steps.map(([name, text]) => `<li><span class="spec-term">${name}</span><p class="spec-desc">${text}</p></li>`).join("")}</ol>
      <div class="limit-row">
        <ul class="limit-list" aria-label="${t.limits}">${limitItems.map(item => `<li>${item}</li>`).join("")}</ul>
        <button class="limit-info" type="button" popovertarget="expiry-note" aria-label="${t.hint}"><span aria-hidden="true">i</span></button>
        <div id="expiry-note" popover>${t.note}</div>
      </div>
    `,
  });
}

export interface DashboardDevice {
  id: string;
  label: string | null;
}

export interface DashboardArtifact {
  id: string;
  filename: string;
  title?: string | null;
  mime: string;
  visibility: string;
  url: string;
  raw_url: string;
  expires_at: string;
  password_protected?: boolean;
  sizeLabel?: string;
  sizeBytes?: number;
  createdAt?: number;
  tags?: string[];
}

// Reserve in display order using stored bytes, never rounded display labels.
function galleryCards(artifacts: DashboardArtifact[], lang: Language) {
  let remaining = 3_000_000;
  return artifacts.map(a => {
    const bytes = a.sizeBytes ?? 0;
    const kind = mimeKind(a.mime);
    const preview = (kind === "image" || kind === "html") && !a.password_protected &&
      bytes > 0 && bytes <= 1_500_000 && bytes <= remaining;
    if (preview) remaining -= bytes;
    return artifactCard(a, preview, lang);
  }).join("");
}

function htmlFrame(url: string, title: string, thumbnail = false): string {
  const attrs = thumbnail ? ' loading="lazy" tabindex="-1" inert' : "";
  return `<iframe src="${esc(htmlRenderUrl(url))}" sandbox="allow-scripts" referrerpolicy="no-referrer" title="${esc(title)}"${attrs}></iframe>`;
}

function thumbnail(a: DashboardArtifact, preview: boolean, lang: Language): string {
  const type = mimeKind(a.mime);
  const label = fileExtLabel(a.filename);
  const tag = `<span class="ext">${esc(label === "file" ? mimeLabel(a.mime) : label)}</span>`;
  if (type === "html" && !a.password_protected && a.sizeBytes) {
    const frame = htmlFrame(a.url, a.title || a.filename, true);
    if (preview) return frame + tag;
    return `<template>${frame}</template><button type="button" class="btn btn-ghost"
      onclick="this.replaceWith(this.previousElementSibling.content)">${translator(lang)("Load preview")}</button>${tag}`;
  }
  if (preview) {
    return `<img src="${esc(a.raw_url)}" alt="" loading="lazy" decoding="async"/>${tag}`;
  }
  if (type === "image") {
    return `<div class="t-photo"><svg viewBox="0 0 180 100" aria-hidden="true">
      <circle cx="133" cy="29" r="16" fill="var(--sky)"/>
      <path d="M0 89 52 31 116 100H0Z" fill="#957eff"/>
      <path d="M53 100 117 51 180 96V100Z" fill="#694de8"/>
    </svg></div>${tag}`;
  }
  if (type === "html") {
    return `<div class="t-web"><div class="window"><i></i><i></i><i></i></div>
      <div class="bd"><div><i></i><i></i><i></i><i></i></div><div class="blk"></div></div></div>${tag}`;
  }
  if (type === "pdf" || type === "markdown") {
    return `<div class="t-doc ${type}"><i class="h"></i><i></i><i class="s"></i><i></i><i class="s"></i><i></i></div>${tag}`;
  }
  if (type === "video" || type === "audio") {
    const wave = Array.from({ length: 30 }, (_, i) => {
      const height = Math.round(8 + 60 * Math.abs(Math.sin(i * 1.7) * Math.sin(i / 9)));
      return `<rect x="${13 + i * 6}" y="${50 - height / 2}" width="3" height="${height}" rx="1"/>`;
    }).join("");
    return `<svg class="av" viewBox="0 0 200 100">${type === "audio" ? wave :
      '<circle cx="100" cy="50" r="27" fill="none" stroke="currentColor" stroke-width="2"/><path d="M93 36v28l22-14Z"/>'}</svg>${tag}`;
  }
  return `<div class="pattern"></div>${tag}`;
}

function expiryLabel(date: string, lang: Language) {
  const ms = Date.parse(date);
  if (!Number.isFinite(ms)) return translator(lang)("Expires") + " " + date.slice(0, 10);
  const delta = ms - Date.now();
  if (lang === "en") return `Expires ${formatExpiresIn(ms)}`;
  const zh = lang === "zh-TW";
  if (delta <= 0) return zh ? "已到期" : "Expiré";
  if (delta < 3600000) return zh ? "不到 1 小時後到期" : "Expire dans moins d’une heure";
  const hours = delta < 86400000;
  const count = Math.round(delta / (hours ? 3600000 : 86400000));
  if (zh) return `${count} ${hours ? "小時" : "天"}後到期`;
  return `Expire dans ${count} ${hours ? "heure" : "jour"}${count > 1 ? "s" : ""}`;
}

function artifactCard(a: DashboardArtifact, preview: boolean, lang: Language): string {
  const tr = translator(lang);
  const expMs = Date.parse(a.expires_at);
  const expLabel = expiryLabel(a.expires_at, lang);
  const remaining = expMs - Date.now();
  const lifetime = expMs - (a.createdAt ?? Date.now());
  const fraction = Number.isFinite(remaining) && lifetime > 0 ? Math.max(0, Math.min(1, remaining / lifetime)) : 0;
  const lock = a.password_protected
    ? `<span class="badge badge-private">${tr("Password")}</span>`
    : "";
  const panelId = `manage-${a.id}`;
  const shareGroup =
    a.visibility === "secret"
      ? `<div class="manage-group" data-share-group>
        <span class="manage-label">${tr("share link")}</span>
        <div class="manage-row">
          <button class="btn btn-ghost" type="button" data-share-action="rotate" data-artifact-id="${esc(a.id)}" onclick="shareAction(this.dataset.artifactId, 'rotate', this)">${tr("Rotate link")}</button>
          <button class="btn btn-ghost" type="button" data-share-action="revoke" data-artifact-id="${esc(a.id)}" onclick="shareAction(this.dataset.artifactId, 'revoke', this)">${tr("Revoke link")}</button>
        </div>
      </div>`
      : "";
  return `<article class="artifact-card" aria-labelledby="title-${esc(a.id)}">
    <div class="artifact-thumb">${thumbnail(a, preview, lang)}</div>
    <div class="card-body">
      <h2 class="artifact-name" id="title-${esc(a.id)}" title="${esc(a.title || a.filename)}">${esc(a.title || a.filename)}</h2>
      <div class="card-file" title="${esc(a.filename)}">${esc(a.title ? a.filename : a.mime)}</div>
      <div class="artifact-meta">
        ${visibilityBadge(a.visibility, lang)}
        ${(a.tags ?? []).map(tag => `<a class="badge" href="/dashboard?tag=${encodeURIComponent(tag)}">${esc(tag)}</a>`).join("")}
        ${lock}
        ${a.sizeLabel ? `<span class="artifact-size">${esc(sizeLabel(a.sizeLabel, lang))}</span>` : ""}
      </div>
      <div class="artifact-expiry${remaining < 86400000 ? " soon" : ""}" title="${esc(a.expires_at)}">
        <span>${esc(expLabel)}</span>
        <progress aria-label="${tr("Lifetime remaining")}" max="1" value="${fraction}"></progress>
      </div>
    </div>
    <div class="artifact-actions" role="group" aria-label="${tr("Actions for")} ${esc(a.title || a.filename)}">
      <a class="btn btn-primary" aria-label="${tr("Open")} ${esc(a.title || a.filename)}" href="${esc(a.url)}">${tr("Open")}</a>
      <button class="btn btn-ghost" type="button" aria-label="${tr("Copy link for")} ${esc(a.title || a.filename)}" data-copy-url="${esc(a.url)}" onclick="copyText(this.dataset.copyUrl)">${tr("Copy")}</button>
      <button class="btn btn-ghost btn-manage" type="button" aria-label="${tr("Manage")} ${esc(a.title || a.filename)}" aria-expanded="false" aria-controls="${esc(panelId)}" onclick="toggleManage(this)">${tr("Manage")} <span class="chev" aria-hidden="true"></span></button>
    </div>
    <div class="manage-panel" id="${esc(panelId)}" hidden>
      ${shareGroup}
      <div class="manage-group">
        <span class="manage-label">${tr("Expires")} <time datetime="${esc(a.expires_at)}">${esc(lang === "en" || !Number.isFinite(expMs) ? a.expires_at.replace("T", " ").slice(0,16) : new Date(expMs).toLocaleString(lang, { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }))} UTC</time></span>
        <div class="manage-row">
          <button class="btn btn-ghost" type="button" data-artifact-id="${esc(a.id)}" onclick="setExpiry(this.dataset.artifactId, '7d', this)">${tr("Expire in 7 days")}</button>
          <button class="btn btn-ghost" type="button" data-artifact-id="${esc(a.id)}" onclick="setExpiry(this.dataset.artifactId, '30d', this)">${tr("Expire in 30 days")}</button>
          <button class="btn btn-ghost" type="button" data-artifact-id="${esc(a.id)}" onclick="setExpiry(this.dataset.artifactId, 'now', this)">${tr("Expire now")}</button>
        </div>
      </div>
      <button class="btn btn-danger btn-block" aria-label="${tr("Delete")} ${esc(a.title || a.filename)}" type="button" data-artifact-id="${esc(a.id)}" onclick="deleteArtifact(this.dataset.artifactId, this)">${tr("Delete")}</button>
    </div>
  </article>`;
}

export function pageDashboard(
  email: string,
  deviceCount: number,
  artifacts: DashboardArtifact[],
  storage?: { used: number; max: number; usedLabel: string; maxLabel: string },
  opts?: { lang?: Language; logoutUrl?: string; settings?: boolean; browse?: DashboardBrowse },
): string {
  const lang = opts?.lang ?? "en";
  const tr = translator(lang);
  const browse = opts?.browse;
  const total = browse?.total ?? artifacts.length;
  const artifactHtml = artifacts.length
    ? `<div class="grid grid-2">${galleryCards(artifacts, lang)}</div>`
    : browse && (browse.q || browse.tags?.length || browse.visibility !== "all")
      ? `<div class="empty"><p>${tr("No matching artifacts. Try another title or filename, or")} <a href="/dashboard">${tr("clear filters")}</a>.</p></div>`
      : `<div class="empty"><p>${tr("Nothing here yet. Try")} <code>agentdrop upload ./file.png</code>.</p></div>`;

  const storageHtml = storage
    ? `<div><div class="stat-value">${esc(sizeLabel(storage.usedLabel, lang))}</div><div class="stat-label">${storage.max ? tr("of") + " " : ""}${esc(sizeLabel(storage.maxLabel, lang))}</div></div>`
    : "";
  return workspacePage({
    title: "Artifacts", lang,
    email,
    admin: !!opts?.settings,
    logoutUrl: opts?.logoutUrl,
    description: "Find files, manage links and change expiry dates.",
    script: actionScript(lang),
    body: `
      <div class="stat-row">
        <div><div class="stat-value">${total}</div><div class="stat-label">${tr("Active artifacts")}</div></div>
        <div><div class="stat-value">${deviceCount}</div><div class="stat-label"><a href="${devicesPath}">${tr("Linked devices")} <span aria-hidden="true">→</span></a></div></div>
        ${storageHtml}
      </div>
      ${browse && (total || browse.q || browse.tags?.length || browse.visibility !== "all") ? artifactToolbar(browse, lang) : ""}
      ${storage?.max && storage.used >= storage.max ? `<p class="quota-warning" role="status">${storage.used > storage.max ? tr("Over quota") : tr("Storage full")}. ${tr("Remove files or request more storage before uploading. Existing shares still work.")}</p>` : ""}
      ${artifactHtml}
      ${browse ? artifactPagination(browse, lang) : ""}
    `,
  });
}

export function pageViewer(opts: {
  lang?: Language;
  id: string;
  title: string;
  filename: string;
  mime: string;
  viewUrl: string;
  rawUrl: string;
  visibility: string;
  expiresAt: string;
  markdownHtml?: string;
  passwordProtected?: boolean;
  /** Render the delete control. Only the owning account can delete from the browser. */
  account?: ChromeOptions;
  canDelete?: boolean;
  /** File size, shown as a badge. */
  sizeBytes?: number;
}): string {
  const {
    id,
    title,
    filename,
    mime,
    viewUrl,
    rawUrl,
    visibility,
    expiresAt,
    markdownHtml,
    passwordProtected,
    canDelete,
    sizeBytes,
  } = opts;
  const lang = opts.lang ?? "en";
  const tr = translator(lang);
  let stage = "";
  const k = mimeKind(mime);
  if (k === "image") {
    stage = `<img src="${esc(rawUrl)}" alt="${esc(title)}"/>`;
  } else if (k === "video") {
    stage = `<video src="${esc(rawUrl)}" controls playsinline></video>`;
  } else if (k === "audio") {
    stage = `<div class="stage-empty">
      <audio src="${esc(rawUrl)}" controls></audio>
    </div>`;
  } else if (k === "pdf") {
    stage = `<iframe src="${esc(rawUrl)}" title="${esc(title)}"></iframe>`;
  } else if (k === "html") {
    stage = htmlFrame(viewUrl, title);
  } else if (k === "markdown" && markdownHtml) {
    stage = markdownHtml;
  } else if (k === "text" || k === "markdown") {
    stage = `<iframe class="stage-text" src="${esc(rawUrl)}" title="${esc(title)}"></iframe>`;
  } else {
    // The browser cannot preview this kind, so the stage shows the file itself.
    stage = `<div class="stage-file-object">
      <div class="file-glyph" aria-hidden="true">${esc(fileExtLabel(filename))}</div>
      <div class="file-facts">
        <p class="file-name">${esc(filename)}</p>
        <p class="file-hint">${tr("No preview for this file type.")}</p>
      </div>
    </div>`;
  }

  const expLabel = expiryLabel(expiresAt, lang);
  const lock = passwordProtected ? `<span class="badge badge-private">${tr("Password")}</span>` : "";
  const size = sizeBytes != null ? `<span class="badge">${esc(sizeLabel(formatBytes(sizeBytes), lang))}</span>` : "";

  return page({
    title,
    ...opts.account, lang,
    activeNav: "dashboard",
    body: `
      <div class="viewer-toolbar">
        <div class="viewer-title">
          <h1 id="file-title">${esc(title)}</h1>
          <button type="button" id="title-toggle" aria-controls="file-title" aria-expanded="false" hidden>${tr("Show full title")}</button>
          <div class="badge-row">
            ${visibilityBadge(visibility, lang)}
            ${lock}
            <span class="badge">${esc(mimeLabel(mime).toUpperCase())}</span>
            ${size}
            <span class="badge">${esc(expLabel)}</span>
          </div>
        </div>
        <div class="viewer-actions">
          <a class="btn btn-primary" href="${esc(rawUrl)}" download>${tr("Download")}</a>
          <button class="btn btn-ghost" type="button" onclick="copyText(location.href)">${tr("Copy link")}</button>
          ${canDelete ? `<button class="btn btn-danger" type="button" data-artifact-id="${esc(id)}" onclick="deleteArtifactAndGo(this.dataset.artifactId, this, '/dashboard')">${tr("Delete")}</button>` : ""}
        </div>
      </div>
      <div class="viewer-stage${k === "markdown" && markdownHtml ? " viewer-stage-doc" : ""}">${stage}</div>
    `,
  });
}

export function pagePasswordGate(opts: {
  lang?: Language;
  id: string;
  title: string;
  secretQs?: string;
  error?: string;
}): string {
  const lang = opts.lang ?? "en";
  const tr = translator(lang);
  const action = `/a/${esc(opts.id)}/unlock${opts.secretQs ?? ""}`;
  const err = opts.error ? `<p class="error" id="password-error" role="alert">${esc(tr(opts.error))}</p>` : "";
  return page({
    title: tr("Password required"), lang,
    narrow: true,
    body: `
      <div class="password-gate">
        <h1>${esc(opts.title)}</h1>
        <p>${tr("This share is password-protected.")}</p>
        ${err}
        <form method="POST" action="${action}">
          <label class="sr-only" for="pw">${tr("Password")}</label>
          <input id="pw"${opts.error ? ' aria-invalid="true" aria-describedby="password-error"' : ""} name="password" type="password" autocomplete="current-password" required autofocus placeholder="${tr("Password")}"/>
          <button class="btn btn-primary btn-block" type="submit">${tr("Unlock")}</button>
        </form>
      </div>
    `,
  });
}

export function pageLinkApprove(code: string, email: string, device?: string, lang: Language = "en"): string {
  const tr = translator(lang);
  return page({
    lang,
    title: tr("Link this machine"),
    narrow: true,
    body: `
      <h1>${tr("Link this machine")}</h1>
      <p class="lead">${tr("Check that the code matches your machine before approving.")}</p>
      ${device ? `<p class="meta-note">${tr("Device")} <strong>${esc(device)}</strong></p>` : ""}
      <div class="code-display">${esc(code)}</div>
      <p class="meta-note">${esc(email)}</p>
      <form class="stack-top" method="POST" action="/link/${esc(code)}">
        <button class="btn btn-primary btn-block" type="submit">${tr("Approve")}</button>
      </form>
      <a class="btn btn-ghost btn-block stack-top" href="/dashboard">${tr("Cancel")}</a>
    `,
  });
}

export function pageLinkSuccess(lang: Language = "en"): string {
  const tr = translator(lang);
  return page({
    lang,
    title: tr("Device linked"),
    narrow: true,
    body: `
      <h1>${tr("Device linked")}</h1><p class="lead">${tr("You can close this tab. Your machine will connect on its next request.")}</p>
      <a class="btn btn-ghost btn-block stack-top" href="/dashboard">${tr("Go to artifacts")}</a>
    `,
  });
}

export function pageExpired(message: string, lang: Language = "en"): string {
  const tr = translator(lang);
  return page({
    lang,
    title: tr("Link expired"),
    narrow: true,
    body: `
      <h1>${tr("Link expired")}</h1>
      <p class="lead">${esc(tr(message))}</p>
      <p class="meta-note">${tr("Run")} <code>agentdrop link</code> ${tr("again on the machine.")}</p>
      <a class="btn btn-ghost btn-block stack-top" href="/">${tr("Home")}</a>
    `,
  });
}

export function pageVerify(siteKey: string, action: string, lang: Language = "en"): string {
  const tr = translator(lang);
  return page({
    lang,
    title: tr("Verify machine"),
    narrow: true,
    body: `
      <h1>${tr("Verify machine")}</h1>
      <p class="lead">${tr("Complete the check to raise upload limits for this device.")}</p>
      <div class="card stack-top" id="card">
        <form id="f" method="POST" action="${esc(action)}">
          <div class="turnstile-wrap" id="turnstile-wrap" tabindex="0" role="region" aria-label="${tr("Verification challenge")}">
            <div id="turnstile" class="cf-turnstile" data-sitekey="${esc(siteKey)}" data-language="${lang}" data-theme="light" data-callback="onTurnstile"></div>
          </div>
        </form>
        <script>
          (function() {
            var wrap = document.getElementById('turnstile-wrap');
            var cs = getComputedStyle(wrap);
            var w = wrap.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
            document.getElementById('turnstile').setAttribute('data-size', w < 310 ? 'compact' : 'flexible');
          })();
        </script>
        <div id="done" hidden class="notice">
          <strong>${tr("Verified.")}</strong> ${tr("Retry your upload.")}
        </div>
        <div id="err" hidden class="notice notice-danger">
          <strong>${tr("Verification failed.")}</strong> <span id="err-msg"></span>
        </div>
      </div>
      <script>
        var submitted = false;
        function onTurnstile(token) {
          if (submitted || !token) return;
          submitted = true;
          var form = document.getElementById('f');
          var fd = new FormData(form);
          if (!fd.get('cf-turnstile-response')) fd.set('cf-turnstile-response', token);
          fetch(form.action, { method: 'POST', body: fd })
            .then(function(r) { return r.json().then(function(j) { return { ok: r.ok, j: j }; }); })
            .then(function(res) {
              if (res.j && res.j.ok) {
                document.getElementById('done').hidden = false;
                document.getElementById('err').hidden = true;
                var w = document.getElementById('turnstile-wrap');
                if (w) { w.hidden = true; w.removeAttribute('tabindex'); }
              } else {
                submitted = false;
                document.getElementById('err').hidden = false;
                document.getElementById('err-msg').textContent = res.j?.error === 'unknown_device' ? ${JSON.stringify(tr("Unknown device"))} : ${JSON.stringify(tr("try again"))};
                if (window.turnstile) window.turnstile.reset('#turnstile');
              }
            })
            .catch(function() {
              submitted = false;
              document.getElementById('err').hidden = false;
              document.getElementById('err-msg').textContent = ${JSON.stringify(tr("network error") + " " + tr("try again"))};
              if (window.turnstile) window.turnstile.reset('#turnstile');
            });
        }
      </script>
      <script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>
    `,
  });
}

export function pageApiDocs(baseUrl: string, config?: Config, account?: ChromeOptions, lang: Language = "en"): string {
  const tr = translator(lang);
  return page({
    ...account, lang,
    title: tr("API reference"),
    activeNav: "docs",
    description: tr("HTTP API for agent machines"),
    body: `
      <div class="page-head">
        <h1>${tr("API reference")}</h1>
        <p class="lead">${tr("Machine uploads use bearer tokens.")} ${config?.loginProvider ? tr("Sign in with ") + config.loginProvider + tr(" to view artifacts and link devices.") : tr("Account login and device linking are disabled on this instance.")}</p>
      </div>
      <p class="meta-links"><a href="https://github.com/L92-Labs/agentdrop/blob/main/docs/API.md" rel="noopener">${tr("Full API documentation")}</a></p>
      <h2 class="section-title">${tr("Quick start")}</h2>
      <p class="lead lead-spaced">${config?.enrollmentRequired ? tr("Set AGENTDROP_ENROLL_TOKEN locally using the enrollment token from your operator. ") : ""}${tr("Initialize once, then replace")} <code>dev_…</code> ${tr("with the returned")} <code>device_token</code>${tr(". Keep it private.")}</p>
      <div class="terminal" tabindex="0" role="region" aria-label="${tr("Quick start commands")}">
        <div class="terminal-label">${tr("init + upload")}</div>
        <pre class="code">curl -X POST ${esc(baseUrl)}/api/v1/device/init${config?.enrollmentRequired ? ' -H "X-Enroll-Token: $AGENTDROP_ENROLL_TOKEN"' : ""}

curl -X POST ${esc(baseUrl)}/api/v1/artifacts \\
  -H "Authorization: Bearer dev_…" \\
  -F "file=@screenshot.png"</pre>
      </div>
      <h2 class="section-title">${tr("Endpoints")}</h2>
      <div class="endpoint">
        <span class="endpoint-method">post</span> <span class="endpoint-path">/api/v1/device/init</span>
        <p class="endpoint-desc">${tr("Issue a new device token. Response includes")} <code>dev_…</code>.</p>
      </div>
      <div class="endpoint">
        <span class="endpoint-method">get</span> <span class="endpoint-path">/api/v1/tags</span>
        <p class="endpoint-desc">${tr("Discover key=value suggestions and retention rules with a device token. Use")} <code>agentdrop tags</code> ${tr("or MCP")} <code>list_tags</code>${tr(". Only send relevant tags.")}</p>
      </div>
      <div class="endpoint">
        <span class="endpoint-method">post</span> <span class="endpoint-path">/api/v1/artifacts</span>
        <p class="endpoint-desc">${tr("Use")} <code>tag=project=website</code> ${tr("and")} <code>tag=type=report</code> ${tr("as form fields. Multipart and MCP accept a")} <code>tags</code> ${tr("array.")}</p>
        <p class="endpoint-desc">${tr("Multipart upload. Requires")} <code>Authorization: Bearer dev_…</code>.</p>
      </div>
      <div class="endpoint">
        <span class="endpoint-method">get</span> <span class="endpoint-path">/a/:id</span>
        <p class="endpoint-desc">${tr("Viewer page (HTML). Add ?s=… for secret links.")}</p>
      </div>
      <div class="endpoint">
        <span class="endpoint-method">get</span> <span class="endpoint-path">/r/:id/:file</span>
        <p class="endpoint-desc">${tr("Original file from the configured storage backend.")}</p>
      </div>
      <div class="endpoint">
        <span class="endpoint-method">get</span> <span class="endpoint-path">/dashboard</span>
        <p class="endpoint-desc">${config?.loginProvider ? tr("Your artifacts. Requires ") + config.loginProvider + "." : tr("Unavailable while account login is disabled.")}</p>
      </div>
      <div class="endpoint">
        <span class="endpoint-method">post</span> <span class="endpoint-path">/mcp</span>
        <p class="endpoint-desc">${tr("MCP JSON-RPC endpoint.")}</p>
      </div>
      <div class="endpoint">
        <span class="endpoint-method">get</span> <span class="endpoint-path">/skill.md</span>
        <p class="endpoint-desc">${tr("Agent skill Markdown. Install in your agent’s skills directory, for example")} <code>~/.agents/skills/agentdrop/SKILL.md</code>.</p>
      </div>
      <div class="endpoint">
        <span class="endpoint-method">get</span> <span class="endpoint-path">/healthz</span>
        <p class="endpoint-desc">${tr("Liveness check.")}</p>
      </div>
    `,
  });
}

/** Preserve text responses for scripts that submit forms without a browser. */
export function formError(c: Context<AppContext>, message: string, status: 400 | 401 | 403 | 404) {
  if (!c.req.header("Accept")?.includes("text/html")) return c.text(message, status);
  const title = { 400: "Check your input", 401: "Sign in required", 403: "Access denied", 404: "Not found" }[status];
  return c.html(pageError(title, message, status, false, languageFor(c)), status);
}

export function pageError(title: string, message: string, code?: number, dashboard = false, lang: Language = "en"): string {
  const tr = translator(lang);
  return page({
    lang,
    title: tr(title),
    narrow: true,
    body: `
      <p class="error-code">${code ?? ""}</p>
      <h1>${esc(tr(title))}</h1>
      <p class="lead">${esc(tr(message))}</p>
      ${dashboard ? `<a class="btn btn-primary btn-block stack-top" href="/dashboard">${tr("Open artifacts")}</a>` : ""}
      <a class="btn btn-ghost btn-block stack-top" href="/">${tr("Home")}</a>
    `,
  });
}

export function wantsHtml(c: { req: { header: (n: string) => string | undefined; path: string } }): boolean {
  const accept = c.req.header("accept") ?? "";
  if (accept.includes("text/html")) return true;
  const p = c.req.path;
  return (
    p === "/" ||
    p === "/api" ||
    p.startsWith("/dashboard") ||
    p.startsWith("/a/") ||
    p.startsWith("/link/") ||
    p.startsWith("/verify/")
  );
}
