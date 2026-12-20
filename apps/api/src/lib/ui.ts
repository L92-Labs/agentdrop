import { copy, type Language } from "./landing";
/** Server-rendered UI (Worker HTML pages). Branding comes from src/brand.ts. */

import type { Config } from "../config";
import type { Context } from "hono";
import type { AppContext } from "../middleware";
import { fontLink, pageHeader, workspacePage, type ChromeOptions } from "./workspace";
import { stack } from "./workspace-art";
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
  <meta name="description" content="${esc(opts.description ?? BRAND.description)}"/>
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
    <footer class="wrap foot"><div>${esc(copy[opts.lang ?? "en"].footer)}${
      BRAND.sourceUrl ? ` · <a class="footer-link" href="${esc(BRAND.sourceUrl)}" rel="noopener">${copy[opts.lang ?? "en"].source}</a>` : ""
    }</div></footer>
  </div>
  ${actionScript}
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
    html: "htm",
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

export function visibilityBadge(v: string): string {
  const cls =
    v === "private" ? "badge-private" : v === "secret" ? "badge-private" : "badge-public";
  return `<span class="badge ${cls}">${esc(v.charAt(0).toUpperCase() + v.slice(1))}</span>`;
}

export function setupSection(baseUrl: string, enrollmentRequired = false, t: typeof copy[Language] = copy.en): string {
  const prompt = setupPrompt(baseUrl, enrollmentRequired);
  return `
      <section id="setup" class="setup-section">
        <h2 class="section-title">${t.machine}</h2>
        <p class="lead lead-spaced">${t.install}</p>
        <div class="prompt-panel">
          <textarea id="setup-prompt" class="prompt-source" readonly aria-hidden="true" tabindex="-1">${esc(prompt)}</textarea>
          <button class="btn btn-primary prompt-copy" type="button" onclick="copyText(document.getElementById('setup-prompt').value, '${t.copied}')">${t.copy}</button>
          <pre class="prompt-text" tabindex="0" role="region" aria-label="${t.prompt}">${esc(prompt)}</pre>
        </div>
        <p class="meta-links">${t.skill}: <a href="${esc(baseUrl)}/skill.md">${esc(baseUrl)}/skill.md</a> · ${t.mcp} <code>${esc(baseUrl)}/mcp</code></p>
      </section>`;
}

export function pageDemo(account?: ChromeOptions): string {
  const sample = renderMarkdown([
    "## Release notes",
    "",
    "The export is ready for review.",
    "",
    "- Added a CSV export to the activity report.",
    "- Confirmed that column names match the report.",
  ].join("\n"));

  return page({
    ...account,
    title: "Sample share",
    body: `
      <h1>Sample share</h1>
      <p class="lead">Preview a sample file and see what viewers see when a share expires. This demo runs in your browser.</p>
      <div class="card stack-top">
        <p>Sample file <strong>release-notes.md</strong></p>
        <div class="demo-controls">
          <label for="demo-expiry">Expires after</label>
          <select id="demo-expiry">
            <option>1 hour</option>
            <option selected>24 hours</option>
            <option>7 days</option>
          </select>
          <button class="btn btn-primary" id="demo-open" type="button" disabled>Preview share</button>
        </div>
        <noscript><p class="meta-note">Enable JavaScript to use the demo.</p></noscript>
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
            <button class="btn btn-ghost" id="demo-expire" type="button">Simulate expiry</button>
          </div>
        </div>
        <div class="viewer-stage viewer-stage-doc">${sample}</div>
      </section>

      <section class="card demo-result stack-top" id="demo-expired" aria-labelledby="demo-expired-title" hidden>
        <h2 id="demo-expired-title" tabindex="-1">Link expired</h2>
        <p class="meta-note">The sample file is no longer available in this preview.</p>
      </section>

      <script>
        (() => {
          const expiry = document.getElementById('demo-expiry');
          const open = document.getElementById('demo-open');
          const preview = document.getElementById('demo-preview');
          const expired = document.getElementById('demo-expired');
          const label = document.getElementById('demo-expiry-label');
          open.addEventListener('click', () => {
            label.textContent = 'Expires in ' + expiry.value;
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
  return page({
    ...account, lang,
    title: t.home,
    activeNav: "home",
    description: t.lead,
    body: `
      <div class="languages" role="group" aria-label="${t.language}">${Object.entries({ en: "English", fr: "Français", "zh-TW": "繁體中文" }).map(([code, label]) => `<a href="/?lang=${code}" lang="${code}"${code === lang ? ' aria-current="true"' : ""}>${label}</a>`).join("")}</div>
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
        <div class="hero-aside">${stack}</div>
      </div>
      <h2 class="section-title">${t.how}</h2>
      <ol class="spec-list">${t.steps.map(([name, text]) => `<li><span class="spec-term">${name}</span><p class="spec-desc">${text}</p></li>`).join("")}</ol>
      <div class="storage-note"><strong>${t.storage}</strong>
        <p>${limits.retentionDays} ${t.days} · ${config?.accessEnabled ? limits.retentionDaysLinked + " " + t.linked + " · " : ""}${limits.maxRetentionDays} ${t.max} · ${formatMb(limits.maxFileBytes)} ${t.per}</p>
      </div>
      ${setupSection(baseUrl, config?.enrollmentRequired, t)}
      <h2 class="section-title">${t.upload}</h2>
          <div class="terminal" tabindex="0" role="region" aria-label="${t.example}">
            <div class="terminal-label">HTTP API</div>
            <pre class="code"><span class="prompt">$ </span><span class="cmd">curl -X POST ${esc(baseUrl)}/api/v1/artifacts</span> \\
  -H <span class="cmd">"Authorization: Bearer dev_…"</span> \\
  -F <span class="cmd">"file=@screenshot.png"</span></pre>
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
function galleryCards(artifacts: DashboardArtifact[]) {
  let remaining = 3_000_000;
  return artifacts.map(a => {
    const bytes = a.sizeBytes ?? 0;
    const preview = mimeKind(a.mime) === "image" && !a.password_protected &&
      bytes > 0 && bytes <= 1_500_000 && bytes <= remaining;
    if (preview) remaining -= bytes;
    return artifactCard(a, preview);
  }).join("");
}

function thumbnail(a: DashboardArtifact, preview: boolean): string {
  const type = mimeKind(a.mime);
  const label = fileExtLabel(a.filename);
  const tag = `<span class="ext">${esc(label === "file" ? mimeLabel(a.mime) : label)}</span>`;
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

function artifactCard(a: DashboardArtifact, preview: boolean): string {
  const expMs = Date.parse(a.expires_at);
  const expLabel = Number.isFinite(expMs)
    ? `Expires ${formatExpiresIn(expMs)}`
    : `exp ${a.expires_at.slice(0, 10)}`;
  const remaining = expMs - Date.now();
  const lifetime = expMs - (a.createdAt ?? Date.now());
  const fraction = Number.isFinite(remaining) && lifetime > 0 ? Math.max(0, Math.min(1, remaining / lifetime)) : 0;
  const lock = a.password_protected
    ? `<span class="badge badge-private">Password</span>`
    : "";
  const panelId = `manage-${a.id}`;
  const shareGroup =
    a.visibility === "secret"
      ? `<div class="manage-group" data-share-group>
        <span class="manage-label">share link</span>
        <div class="manage-row">
          <button class="btn btn-ghost" type="button" data-share-action="rotate" data-artifact-id="${esc(a.id)}" onclick="shareAction(this.dataset.artifactId, 'rotate', this)">Rotate link</button>
          <button class="btn btn-ghost" type="button" data-share-action="revoke" data-artifact-id="${esc(a.id)}" onclick="shareAction(this.dataset.artifactId, 'revoke', this)">Revoke link</button>
        </div>
      </div>`
      : "";
  return `<article class="artifact-card" aria-labelledby="title-${esc(a.id)}">
    <div class="artifact-thumb" aria-hidden="true">${thumbnail(a, preview)}</div>
    <div class="card-body">
      <h2 class="artifact-name" id="title-${esc(a.id)}" title="${esc(a.title || a.filename)}">${esc(a.title || a.filename)}</h2>
      <div class="card-file" title="${esc(a.filename)}">${esc(a.title ? a.filename : a.mime)}</div>
      <div class="artifact-meta">
        ${visibilityBadge(a.visibility)}
        ${(a.tags ?? []).map(tag => `<a class="badge" href="/dashboard?tag=${encodeURIComponent(tag)}">${esc(tag)}</a>`).join("")}
        ${lock}
        ${a.sizeLabel ? `<span class="artifact-size">${esc(a.sizeLabel)}</span>` : ""}
      </div>
      <div class="artifact-expiry${remaining < 86400000 ? " soon" : ""}" title="${esc(a.expires_at)}">
        <span>${esc(expLabel)}</span>
        <progress aria-label="Lifetime remaining" max="1" value="${fraction}"></progress>
      </div>
    </div>
    <div class="artifact-actions" role="group" aria-label="Actions for ${esc(a.title || a.filename)}">
      <a class="btn btn-primary" aria-label="Open ${esc(a.title || a.filename)}" href="${esc(a.url)}">Open</a>
      <button class="btn btn-ghost" type="button" aria-label="Copy link for ${esc(a.title || a.filename)}" data-copy-url="${esc(a.url)}" onclick="copyText(this.dataset.copyUrl)">Copy</button>
      <button class="btn btn-ghost btn-manage" type="button" aria-label="Manage ${esc(a.title || a.filename)}" aria-expanded="false" aria-controls="${esc(panelId)}" onclick="toggleManage(this)">Manage <span class="chev" aria-hidden="true"></span></button>
    </div>
    <div class="manage-panel" id="${esc(panelId)}" hidden>
      ${shareGroup}
      <div class="manage-group">
        <span class="manage-label">Expires <time datetime="${esc(a.expires_at)}">${esc(a.expires_at.replace("T", " ").slice(0,16))} UTC</time></span>
        <div class="manage-row">
          <button class="btn btn-ghost" type="button" data-artifact-id="${esc(a.id)}" onclick="setExpiry(this.dataset.artifactId, '7d', this)">Expire in 7 days</button>
          <button class="btn btn-ghost" type="button" data-artifact-id="${esc(a.id)}" onclick="setExpiry(this.dataset.artifactId, '30d', this)">Expire in 30 days</button>
          <button class="btn btn-ghost" type="button" data-artifact-id="${esc(a.id)}" onclick="setExpiry(this.dataset.artifactId, 'now', this)">Expire now</button>
        </div>
      </div>
      <button class="btn btn-danger btn-block" aria-label="Delete ${esc(a.title || a.filename)}" type="button" data-artifact-id="${esc(a.id)}" onclick="deleteArtifact(this.dataset.artifactId, this)">Delete</button>
    </div>
  </article>`;
}

export function pageDashboard(
  email: string,
  devices: DashboardDevice[],
  artifacts: DashboardArtifact[],
  storage?: { used: number; max: number; usedLabel: string; maxLabel: string },
  opts?: { logoutUrl?: string; maxFileLabel?: string; settings?: boolean; browse?: DashboardBrowse },
): string {
  const deviceHtml =
    devices.length > 0
      ? devices
          .map((d) => {
            const name = d.label
              ? `<span>${esc(d.label)}</span><code class="device-id">${esc(d.id)}</code>`
              : `<code>${esc(d.id)}</code>`;
            return `<div class="device-row">
              <span class="badge">Device</span>
              <span class="device-name">${name}</span>
              <button class="btn btn-danger" type="button" aria-label="Revoke ${esc(d.label || d.id)}" data-device-id="${esc(d.id)}" onclick="revokeDevice(this.dataset.deviceId, this)">Revoke</button>
            </div>`;
          })
          .join("")
      : `<div class="empty"><p>No linked devices yet.</p></div>`;

  const browse = opts?.browse;
  const total = browse?.total ?? artifacts.length;
  const artifactHtml = artifacts.length
    ? `<div class="grid grid-2">${galleryCards(artifacts)}</div>`
    : browse && (browse.q || browse.tags?.length || browse.visibility !== "all")
      ? `<div class="empty"><p>No matching artifacts. Try another title or filename, or <a href="/dashboard">clear filters</a>.</p></div>`
      : `<div class="empty"><p>Nothing here yet. Try <code>agentdrop upload ./file.png</code>.</p></div>`;

  const storageHtml = storage
    ? `<div><div class="stat-value">${esc(storage.usedLabel)}</div><div class="stat-label">of ${esc(storage.maxLabel)}</div></div>`
    : "";
  return workspacePage({
    title: "Artifacts",
    email,
    admin: !!opts?.settings,
    logoutUrl: opts?.logoutUrl,
    description: "Find files, manage links and change expiry dates.",
    script: actionScript,
    body: `
      <div class="stat-row">
        <div><div class="stat-value">${total}</div><div class="stat-label">Active artifacts</div></div>
        <div><div class="stat-value">${devices.length}</div><div class="stat-label"><a href="#devices">Linked devices <span aria-hidden="true">↓</span></a></div></div>
        ${storageHtml}
      </div>
      ${browse && (total || browse.q || browse.tags?.length || browse.visibility !== "all") ? artifactToolbar(browse) : ""}
      ${storage?.max && storage.used >= storage.max ? `<p class="quota-warning" role="status">${storage.used > storage.max ? "Over quota" : "Storage full"}. Remove files or request more storage before uploading. Existing shares still work.</p>` : ""}
      ${artifactHtml}
      ${browse ? artifactPagination(browse) : ""}
      <section id="devices" class="frame"><div class="card">
        <h2>Linked devices</h2>
        <p>Run <code>agentdrop link</code> on a machine to connect it.${opts?.maxFileLabel ? " Maximum file size " + esc(opts.maxFileLabel) + "." : ""}</p>
        ${deviceHtml}
      </div></section>
    `,
  });
}

export function pageViewer(opts: {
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
    stage = `<iframe src="${esc(htmlRenderUrl(viewUrl))}" sandbox="" title="${esc(title)}"></iframe>`;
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
        <p class="file-hint">No preview for this file type.</p>
      </div>
    </div>`;
  }

  const expMs = Date.parse(expiresAt);
  const expLabel = Number.isFinite(expMs)
    ? `Expires ${formatExpiresIn(expMs)}`
    : `exp ${expiresAt.slice(0, 10)}`;
  const lock = passwordProtected ? `<span class="badge badge-private">Password</span>` : "";
  const size = sizeBytes != null ? `<span class="badge">${esc(formatBytes(sizeBytes))}</span>` : "";

  return page({
    title,
    ...opts.account,
    activeNav: "dashboard",
    body: `
      <div class="viewer-toolbar">
        <div class="viewer-title">
          <h1 id="file-title">${esc(title)}</h1>
          <button type="button" id="title-toggle" aria-controls="file-title" aria-expanded="false" hidden>Show full title</button>
          <div class="badge-row">
            ${visibilityBadge(visibility)}
            ${lock}
            <span class="badge">${esc(mimeLabel(mime).toUpperCase())}</span>
            ${size}
            <span class="badge">${esc(expLabel)}</span>
          </div>
        </div>
        <div class="viewer-actions">
          <a class="btn btn-primary" href="${esc(rawUrl)}" download>Download</a>
          <button class="btn btn-ghost" type="button" onclick="copyText(location.href)">Copy link</button>
          ${canDelete ? `<button class="btn btn-danger" type="button" data-artifact-id="${esc(id)}" onclick="deleteArtifactAndGo(this.dataset.artifactId, this, '/dashboard')">Delete</button>` : ""}
        </div>
      </div>
      <div class="viewer-stage${k === "markdown" && markdownHtml ? " viewer-stage-doc" : ""}">${stage}</div>
    `,
  });
}

export function pagePasswordGate(opts: {
  id: string;
  title: string;
  secretQs?: string;
  error?: string;
}): string {
  const action = `/a/${esc(opts.id)}/unlock${opts.secretQs ?? ""}`;
  const err = opts.error ? `<p class="error" id="password-error" role="alert">${esc(opts.error)}</p>` : "";
  return page({
    title: "password required",
    narrow: true,
    body: `
      <div class="password-gate">
        <h1>${esc(opts.title)}</h1>
        <p>This share is password-protected.</p>
        ${err}
        <form method="POST" action="${action}">
          <label class="sr-only" for="pw">Password</label>
          <input id="pw"${opts.error ? ' aria-invalid="true" aria-describedby="password-error"' : ""} name="password" type="password" autocomplete="current-password" required autofocus placeholder="Password"/>
          <button class="btn btn-primary btn-block" type="submit">Unlock</button>
        </form>
      </div>
    `,
  });
}

export function pageLinkApprove(code: string, email: string, device?: string): string {
  return page({
    title: "link device",
    narrow: true,
    body: `
      <h1>Link this machine</h1>
      <p class="lead">Check that the code matches your machine before approving.</p>
      ${device ? `<p class="meta-note">Device <strong>${esc(device)}</strong></p>` : ""}
      <div class="code-display">${esc(code)}</div>
      <p class="meta-note">${esc(email)}</p>
      <form class="stack-top" method="POST" action="/link/${esc(code)}">
        <button class="btn btn-primary btn-block" type="submit">Approve</button>
      </form>
      <a class="btn btn-ghost btn-block stack-top" href="/dashboard">Cancel</a>
    `,
  });
}

export function pageLinkSuccess(): string {
  return page({
    title: "linked",
    narrow: true,
    body: `
      <h1>Device linked</h1><p class="lead">You can close this tab. Your machine will connect on its next request.</p>
      <a class="btn btn-ghost btn-block stack-top" href="/dashboard">Go to artifacts</a>
    `,
  });
}

export function pageExpired(message: string): string {
  return page({
    title: "expired",
    narrow: true,
    body: `
      <h1>Link expired</h1>
      <p class="lead">${esc(message)}</p>
      <p class="meta-note">Run <code>agentdrop link</code> again on the machine.</p>
      <a class="btn btn-ghost btn-block stack-top" href="/">Home</a>
    `,
  });
}

export function pageVerify(siteKey: string, action: string): string {
  return page({
    title: "verify",
    narrow: true,
    body: `
      <h1>Verify machine</h1>
      <p class="lead">Complete the check to raise upload limits for this device.</p>
      <div class="card stack-top" id="card">
        <form id="f" method="POST" action="${esc(action)}">
          <div class="turnstile-wrap" id="turnstile-wrap" tabindex="0" role="region" aria-label="Verification challenge">
            <div id="turnstile" class="cf-turnstile" data-sitekey="${esc(siteKey)}" data-theme="light" data-callback="onTurnstile"></div>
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
          <strong>Verified.</strong> Retry your upload.
        </div>
        <div id="err" hidden class="notice notice-danger">
          <strong>Verification failed.</strong> <span id="err-msg"></span>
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
                document.getElementById('err-msg').textContent = (res.j && res.j.error) || 'try again';
                if (window.turnstile) window.turnstile.reset('#turnstile');
              }
            })
            .catch(function() {
              submitted = false;
              document.getElementById('err').hidden = false;
              document.getElementById('err-msg').textContent = 'network error — try again';
              if (window.turnstile) window.turnstile.reset('#turnstile');
            });
        }
      </script>
      <script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>
    `,
  });
}

export function pageApiDocs(baseUrl: string, config?: Config, account?: ChromeOptions): string {
  return page({
    ...account,
    title: "api",
    activeNav: "docs",
    description: "HTTP API for agent machines",
    body: `
      <div class="page-head">
        <h1>API reference</h1>
        <p class="lead">Machine uploads use bearer tokens. ${config?.loginProvider ? "Sign in with " + config.loginProvider + " to view artifacts and link devices." : "Account login and device linking are disabled on this instance."}</p>
      </div>
      <p class="meta-links"><a href="https://github.com/L92-Labs/agentdrop/blob/main/docs/API.md" rel="noopener">Full API documentation</a></p>
      <h2 class="section-title">Quick start</h2>
      <p class="lead lead-spaced">${config?.enrollmentRequired ? "Set AGENTDROP_ENROLL_TOKEN locally using the enrollment token from your operator. " : ""}Initialize once, then replace <code>dev_…</code> with the returned <code>device_token</code>. Keep it private.</p>
      <div class="terminal" tabindex="0" role="region" aria-label="Quick start commands">
        <div class="terminal-label">init + upload</div>
        <pre class="code">curl -X POST ${esc(baseUrl)}/api/v1/device/init${config?.enrollmentRequired ? ' -H "X-Enroll-Token: $AGENTDROP_ENROLL_TOKEN"' : ""}

curl -X POST ${esc(baseUrl)}/api/v1/artifacts \\
  -H "Authorization: Bearer dev_…" \\
  -F "file=@screenshot.png"</pre>
      </div>
      <h2 class="section-title">Endpoints</h2>
      <div class="endpoint">
        <span class="endpoint-method">post</span> <span class="endpoint-path">/api/v1/device/init</span>
        <p class="endpoint-desc">Issue a new device token. Response includes <code>dev_…</code>.</p>
      </div>
      <div class="endpoint">
        <span class="endpoint-method">get</span> <span class="endpoint-path">/api/v1/tags</span>
        <p class="endpoint-desc">Discover key=value suggestions and retention rules with a device token. Use <code>agentdrop tags</code> or MCP <code>list_tags</code>. Only send relevant tags.</p>
      </div>
      <div class="endpoint">
        <span class="endpoint-method">post</span> <span class="endpoint-path">/api/v1/artifacts</span>
        <p class="endpoint-desc">Use <code>tag=project=website</code> and <code>tag=type=report</code> as form fields. Multipart and MCP accept a <code>tags</code> array.</p>
        <p class="endpoint-desc">Multipart upload. Requires <code>Authorization: Bearer dev_…</code>.</p>
      </div>
      <div class="endpoint">
        <span class="endpoint-method">get</span> <span class="endpoint-path">/a/:id</span>
        <p class="endpoint-desc">Viewer page (HTML). Add ?s=… for secret links.</p>
      </div>
      <div class="endpoint">
        <span class="endpoint-method">get</span> <span class="endpoint-path">/r/:id/:file</span>
        <p class="endpoint-desc">Original file from the configured storage backend.</p>
      </div>
      <div class="endpoint">
        <span class="endpoint-method">get</span> <span class="endpoint-path">/dashboard</span>
        <p class="endpoint-desc">${config?.loginProvider ? "Your artifacts. Requires " + config.loginProvider + "." : "Unavailable while account login is disabled."}</p>
      </div>
      <div class="endpoint">
        <span class="endpoint-method">post</span> <span class="endpoint-path">/mcp</span>
        <p class="endpoint-desc">MCP JSON-RPC endpoint.</p>
      </div>
      <div class="endpoint">
        <span class="endpoint-method">get</span> <span class="endpoint-path">/skill.md</span>
        <p class="endpoint-desc">Agent skill Markdown. Install in your agent’s skills directory, for example <code>~/.agents/skills/agentdrop/SKILL.md</code>.</p>
      </div>
      <div class="endpoint">
        <span class="endpoint-method">get</span> <span class="endpoint-path">/healthz</span>
        <p class="endpoint-desc">Liveness check.</p>
      </div>
    `,
  });
}

/** Preserve text responses for scripts that submit forms without a browser. */
export function formError(c: Context<AppContext>, message: string, status: 400 | 401 | 403 | 404) {
  if (!c.req.header("Accept")?.includes("text/html")) return c.text(message, status);
  const title = { 400: "Check your input", 401: "Sign in required", 403: "Access denied", 404: "Not found" }[status];
  return c.html(pageError(title, message, status), status);
}

export function pageError(title: string, message: string, code?: number, dashboard = false): string {
  return page({
    title,
    narrow: true,
    body: `
      <p class="error-code">${code ?? ""}</p>
      <h1>${esc(title)}</h1>
      <p class="lead">${esc(message)}</p>
      ${dashboard ? '<a class="btn btn-primary btn-block stack-top" href="/dashboard">Open artifacts</a>' : ""}
      <a class="btn btn-ghost btn-block stack-top" href="/">Home</a>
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
