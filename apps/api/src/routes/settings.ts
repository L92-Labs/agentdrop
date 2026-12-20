import { languageFor, translator, limitLabel } from "../lib/i18n";
import { parseRules } from "../lib/tags";
import { Hono } from "hono";
import { accessLogoutUrl } from "../lib/access";
import type { AppContext } from "../middleware";
import { loadConfig } from "../config";
import { isAdmin, userUsage } from "../lib/admin";
import { fields, MB, restrictSettings, saveSettings, type Settings } from "../lib/instance-settings";
import { formError } from "../lib/ui";
import { adminControls, saveButton, settingsForm, usersPanel } from "../lib/ui-admin";
import { settingsPath as path, workspacePage } from "../lib/workspace";
import { totalStorageUsed } from "../lib/device";
import { esc } from "../lib/ui-esc";
import { VISIBILITIES, type Visibility } from "../shared";

export const settingsRoutes = new Hono<AppContext>();

settingsRoutes.use(path, async (c, next) => {
  c.header("Cache-Control", "no-store");

  if (!await isAdmin(c.env, c.get("accessAccount"))) return formError(c, "Forbidden", 403);
  return next();
});

function pageNumber(value?: string) {
  const n = Number(value);
  return Number.isSafeInteger(n) && n > 0 && n <= 1000000 ? n : 1;
}

settingsRoutes.get(path, async (c) => {
  const lang = languageFor(c);
  const tr = translator(lang);
  const config = c.get("config");
  const users = c.req.query("tab") === "users";
  const n = pageNumber(c.req.query("page"));
  const account = c.get("accessAccount")!;
  const nonce = crypto.randomUUID();
  c.header("Content-Security-Policy", `default-src 'none'; connect-src 'self'; style-src 'self' 'unsafe-inline'; font-src data:; script-src 'nonce-${nonce}'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'`);
  const q = (c.req.query("q") ?? "").trim().slice(0, 200);
  const requested = c.req.query("role");
  const role = requested === "admin" || requested === "member" ? requested : "all";
  const body = users
    ? usersPanel(await userUsage(c.env.DB, (n - 1) * 25, q, role, c.env.SETTINGS_ADMIN_EMAILS), config, n, q, role, lang)
    : settingsForm(config, loadConfig(c.env, c.req.url), await totalStorageUsed(c.env.DB), lang);
  const notice = c.req.query("saved") ? (users ? "Quota saved." : "Settings saved.") : "";
  return c.html(workspacePage({
    lang,
    title: users ? "Users" : "Settings",
    email: account.email ?? account.id,
    admin: true,
    nonce,
    logoutUrl: accessLogoutUrl(c.env.CF_ACCESS_TEAM_DOMAIN, config.publicBaseUrl),
    description: users ? "Review storage use and set individual quotas." :
      `${tr("Manage uploads and sharing for")} <strong>${esc(new URL(config.publicBaseUrl).host)}</strong>`,
    action: users ? "" : saveButton(lang),
    body: (notice ? `<p class="notice" role="status">${tr(notice)}</p>` : "") + body,
    script: adminControls(nonce, lang),
  }));
});

// Decimal MB need not be an integral number of bytes. Never round above a cap.
function scaledValue(raw: unknown, scale: number) {
  const value = Number(raw) * scale;
  if (scale !== MB || value === 0) return value;
  return value < 1 ? NaN : Math.floor(value);
}

function quota(raw: unknown, scale: number, ceiling: number) {
  if (raw === "") return null;
  const n = scaledValue(raw, scale);
  return Number.isSafeInteger(n) && n > 0 && (!ceiling || n <= ceiling) ? n : NaN;
}

settingsRoutes.post(path, async (c) => {
  const base = loadConfig(c.env, c.req.url);
  if (c.req.header("Origin") !== new URL(base.publicBaseUrl).origin) return formError(c, "Forbidden origin", 403);
  const form = await c.req.formData().catch(() => null);
  if (!form) return formError(c, "Invalid form", 400);
  const lang = languageFor(c);
  const tr = translator(lang);
  const inline = c.req.header("Accept") === "application/json";
  const invalid = (message: string, field?: string) =>
    inline ? c.json({ message: tr(message), field }, 400) : formError(c, message, 400);
  const saved = (url: string) => inline ? c.json({ url }) : c.redirect(url, 303);
  const account = form.get("account");
  if (typeof account === "string") {
    const limits = c.get("config").limits;
    const bytes = quota(form.get("storage"), MB, limits.maxStorageBytes);
    const count = quota(form.get("artifacts"), 1, limits.maxArtifacts);
    if (Number.isNaN(bytes)) return invalid("Enter storage within the instance limit or leave blank to inherit.", "storage");
    if (Number.isNaN(count)) return invalid("Enter a positive whole number within the instance limit or leave blank to inherit.", "artifacts");
    const updated = await c.env.DB.prepare("UPDATE accounts SET quota_bytes = ?, quota_artifacts = ? WHERE id = ? RETURNING id")
      .bind(bytes, count, account).first();
    if (!updated) return formError(c, "Unknown account", 404);
    const params = new URLSearchParams({ tab: "users", page: String(pageNumber(c.req.query("page"))), saved: "1" });
    for (const key of ["role", "q"]) {
      const value = c.req.query(key);
      if (value) params.set(key, value.slice(0, 200));
    }
    return saved(path + "?" + params);
  }
  if (form.get("reset") === "true") {
    await saveSettings(c.env.DB, {});
    return saved(path + "?saved=1");
  }
  const allowed = form.getAll("allowed") as Visibility[];
  const defaultVisibility = (form.get("defaultVisibility") ?? base.visibility.defaultVisibility) as Visibility;
  if (!VISIBILITIES.includes(defaultVisibility) || allowed.some(v => !VISIBILITIES.includes(v))) {
    return invalid("Choose a permitted visibility.");
  }
  const requested: Settings = { allowed, defaultVisibility };
  for (const [key, label, scale, kind] of fields) {
    const input = form.get(key);
    if (input === null) continue;
    const value = scaledValue(input, scale);
    const days = key.toLowerCase().includes("retention");
    if (typeof input !== "string" || !input.trim() || !Number.isFinite(value) ||
        (!days && !Number.isSafeInteger(value)) || value < 0 || (kind === "positive" && !value)) {
      return invalid(tr("Invalid value for ") + limitLabel(label, lang), key);
    }
    if (value !== 0 || kind !== "quota") requested[key] = value;
  }
  const effective = restrictSettings(base, requested);
  const tags = parseRules(form, effective.limits.maxRetentionDays);
  if (!tags) return invalid("Use one unique key=value per line, optionally followed by a lifetime from 1h to the maximum. Up to 200 lines.", "tagRules");
  requested.tagPolicy = tags;
  if ((allowed.length && !allowed.includes(defaultVisibility)) ||
      effective.visibility.allowed.length !== new Set(allowed).size ||
      (allowed.length && effective.visibility.defaultVisibility !== defaultVisibility)) {
    return invalid("Choose an allowed default within the environment policy.");
  }
  for (const [key, label] of fields) {
    if (requested[key] != null && effective.limits[key] !== requested[key]) {
      return invalid(limitLabel(label, lang) + tr(" exceeds the applicable limit."), key);
    }
  }
  await saveSettings(c.env.DB, requested);
  return saved(path + "?saved=1");
});
