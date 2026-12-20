import { translator } from "./i18n";
import { copy, type Language } from "./landing";
import type { Context } from "hono";
import type { AppContext } from "../middleware";
import { accessLogoutUrl } from "./access";
import { isAdmin } from "./admin";
import { BRAND } from "../brand";
import { esc } from "./ui-esc";
import { icon, mark } from "./workspace-art";
import { workspaceStyles } from "./workspace-css";

const brand = BRAND.name === "agentdrop" ? "Agentdrop" : esc(BRAND.name);
export const fontLink = BRAND.fontsUrl ? `<link rel="stylesheet" href="${esc(BRAND.fontsUrl)}">` : "";
export const settingsPath = "/dashboard/settings";

export function pageFooter(lang: Language = "en") {
  const source = BRAND.sourceUrl;
  const label = /^https:\/\/github\.com\//i.test(source) ? "GitHub" : copy[lang].source;
  return `<footer class="wrap foot">
    <b>${esc(BRAND.footer) || brand}</b>
    <a href="/api">API</a>
    <a href="/skill.md">${copy[lang].skill}</a>
    ${source ? `<a href="${esc(source)}" rel="noopener">${label}</a>` : ""}
  </footer>`;
}

export function initials(email: string) {
  const name = email.split("@")[0];
  return esc(name.split(/[._ -]+/).filter(Boolean).slice(0, 2).map(word => word[0]).join("").toUpperCase());
}

export interface ChromeOptions {
  lang?: Language;
  email?: string;
  admin?: boolean;
  logoutUrl?: string;
  nonce?: string;
}

export async function signedInMenu(c: Context<AppContext>): Promise<ChromeOptions | undefined> {
  const account = c.get("accessAccount");
  if (!account) return undefined;
  c.header("Cache-Control", "private, no-store");
  return {
    email: account.email ?? account.id,
    admin: await isAdmin(c.env, account),
    logoutUrl: accessLogoutUrl(c.env.CF_ACCESS_TEAM_DOMAIN, c.get("config").publicBaseUrl),
  };
}

type Screen = "Settings" | "Users" | "Artifacts" | "Devices" | "Home" | "API";
export const devicesPath = "/dashboard/devices";

// Only fixed destinations are eligible. Never speculate on a share, logout,
// filtered URL or form. Browsers retain control over credential and cache rules.
function navigationScript(screen: Screen | undefined, opts: ChromeOptions) {
  const nonce = opts.nonce ? ` nonce="${esc(opts.nonce)}"` : "";
  const urls = ["/", "/api"].filter(url => url !== (screen === "Home" ? "/" : screen === "API" ? "/api" : ""));
  if (opts.email && screen && screen !== "Artifacts") urls.push("/dashboard");
  const rules = { prefetch: [
    { urls, referrer_policy: "no-referrer", eagerness: "immediate" },
    { referrer_policy: "no-referrer", where: { selector_matches: ".nav a[data-warm]" }, eagerness: "moderate" },
    { referrer_policy: "no-referrer", where: { selector_matches: ".identity[open] a[data-warm]" }, eagerness: "immediate" },
  ] };
  return `<script type="speculationrules"${nonce}>${JSON.stringify(rules)}</script>
  <script${nonce}>
  (() => {
    const menu = document.querySelector('.identity');
    document.querySelector('#language')?.addEventListener('change', event => {
      const url = new URL(location.href);
      url.pathname = url.pathname.replace(/^(\\/a\\/[^/]+)\\/unlock$/, '$1');
      url.searchParams.set('lang', event.target.value);
      location.assign(url.href);
    });
    document.addEventListener('click', event => {
      if (menu && !menu.contains(event.target)) menu.open = false;
      const link = event.target.closest('header a');
      if (!link || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (link.origin !== location.origin || link.hash || link.href === location.href) return;
      document.documentElement.classList.add('navigating');
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && menu?.open) {
        menu.open = false;
        menu.querySelector('summary').focus();
      }
    });
    menu?.addEventListener('focusout', event => {
      if (event.relatedTarget && !menu.contains(event.relatedTarget)) menu.open = false;
    });
    window.addEventListener('pageshow', () => {
      if (menu) menu.open = false;
      document.documentElement.classList.remove('navigating');
    });
  })();
  </script>`;
}

export function pageHeader(screen: Screen | undefined, opts: ChromeOptions = {}) {
  const t = copy[opts.lang ?? "en"];
  const tr = translator(opts.lang);
  function link(name: Screen, href: string, warm = false) {
    return `<a href="${href}"${screen === name ? ' aria-current="page"' : warm ? " data-warm" : ""}>${name === "Home" ? t.home : name === "Artifacts" ? t.files : tr(name)}</a>`;
  }
  const logout = opts.logoutUrl
    ? `<a class="btn btn-ghost topbar-logout" href="${esc(opts.logoutUrl)}" aria-label="${tr("Log out")}">${icon("logout")}${tr("Log out")}</a>` : "";
  const account = opts.email ? `<details class="identity">
    <summary aria-label="${t.workspace}"><span class="avatar" aria-hidden="true">${initials(opts.email)}</span><span>${t.workspace}</span><i aria-hidden="true"></i></summary>
    <div class="account-panel">
      <strong>${esc(opts.email)}</strong><small>${tr(opts.admin ? "Administrator" : "Member")}</small>
      ${opts.admin ? link("Settings", settingsPath, true) + link("Users", settingsPath + "?tab=users", true) : ""}
      <a href="${devicesPath}"${screen === "Devices" ? ' aria-current="page"' : " data-warm"}>${tr("Devices")}</a>
      ${logout}
    </div>
  </details>` : logout || `<a class="workspace-link" href="/dashboard">${t.workspace} ↗</a>`;
  return `<a class="skip" href="#main">${tr("Skip to content")}</a><header><div class="wrap bar">
    <a class="brand" href="/">${mark}${brand}</a>
    <nav class="nav" aria-label="${tr("Main")}">${link("Home", "/")}${link("Artifacts", "/dashboard", !opts.email || !screen)}${link("API", "/api")}</nav>
    <div class="account-tools">
      <label class="locale"><span aria-hidden="true">${opts.lang === "zh-TW" ? "繁中" : opts.lang === "fr" ? "FR" : "EN"} ▾</span>
        <select id="language" aria-label="${t.language}">${Object.entries({ en:"English", fr:"Français", "zh-TW":"繁體中文" }).map(([code, label]) =>
          `<option lang="${code}" value="${code}"${code === (opts.lang ?? "en") ? " selected" : ""}>${label}</option>`).join("")}</select>
      </label>
      ${account}
    </div>
  </div></header>${navigationScript(screen, opts)}`;
}

export function workspacePage(opts: ChromeOptions & {
  title: "Settings" | "Users" | "Artifacts" | "Devices";
  email: string;
  admin: boolean;
  description: string;
  action?: string;
  body: string;
  script: string;
}) {
  const tr = translator(opts.lang);
  return `<!doctype html>
<html lang="${opts.lang ?? "en"}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="same-origin">
<title>${tr(opts.title)} · ${brand}</title>
${fontLink}
<style>${workspaceStyles}</style></head>
<body>
${pageHeader(opts.title, opts)}
<main class="wrap" id="main" tabindex="-1">
  <div class="intro"><div><h1>${tr(opts.title)}</h1><p>${tr(opts.description)}</p></div>${opts.action ?? ""}</div>
  ${opts.body}
</main>
${pageFooter(opts.lang)}
${opts.script}</body></html>`;
}
