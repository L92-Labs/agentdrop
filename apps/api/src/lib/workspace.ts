import { BRAND } from "../brand";
import { esc } from "./ui-esc";
import { icon, mark, sparks } from "./workspace-art";
import { workspaceStyles } from "./workspace-css";

export const brand = BRAND.name === "agentdrop" ? "Agentdrop" : esc(BRAND.name);
export const fontLink = BRAND.fontsUrl ? `<link rel="stylesheet" href="${esc(BRAND.fontsUrl)}">` : "";

export function pageHeader(nav: string, account = "") {
  return `<a class="skip" href="#main">Skip to content</a><header><div class="wrap bar">
    <a class="brand" href="/">${mark}${brand}</a>
    ${nav}
    ${account}
  </div></header>`;
}

export const settingsPath = "/dashboard/settings";

export function initials(email: string) {
  const name = email.split("@")[0];
  return esc(name.split(/[._ -]+/).filter(Boolean).slice(0, 2).map(word => word[0]).join("").toUpperCase());
}

type Screen = "Settings" | "Users" | "Artifacts";

export function workspacePage(opts: {
  title: Screen;
  email: string;
  admin: boolean;
  description: string;
  action?: string;
  logoutUrl?: string;
  body: string;
  script: string;
}) {
  function tab(name: Screen, href: string, symbol: Parameters<typeof icon>[0]) {
    return `<a href="${href}"${name === opts.title ? ' aria-current="page"' : ""}>${icon(symbol)}${name}</a>`;
  }

  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="same-origin">
<title>${opts.title} · ${brand}</title>
${fontLink}
<style>${workspaceStyles}</style></head>
<body>
${pageHeader(`<nav aria-label="Workspace">
    ${opts.admin ? tab("Settings", settingsPath, "settings") + tab("Users", settingsPath + "?tab=users", "users") : ""}
    ${tab("Artifacts", "/dashboard", "box")}
    ${opts.admin ? "" : '<a href="#devices">Devices</a>'}
  </nav>`, `<div class="identity"><div class="avatar" aria-hidden="true">${initials(opts.email)}</div>
    <div class="account-name"><span title="${esc(opts.email)}">${esc(opts.email)}</span><small>${opts.admin ? "Administrator" : "Member"}</small></div>
    ${opts.logoutUrl ? `<a class="btn btn-ghost topbar-logout" href="${esc(opts.logoutUrl)}" title="Log out" aria-label="Log out">${icon("logout")}<span>Log out</span></a>` : ""}
  </div>`)}
<main class="wrap" id="main" tabindex="-1">
  <div class="intro"><div><h1>${opts.title}${sparks}</h1><p>${opts.description}</p></div>${opts.action ?? ""}</div>
  ${opts.body}
</main>
  <footer class="wrap foot row"><a href="/api">API documentation</a>
    <b>${brand}</b>
  </footer>
${opts.script}</body></html>`;
}
