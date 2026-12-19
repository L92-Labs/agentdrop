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
  const config = c.get("config");
  const users = c.req.query("tab") === "users";
  const n = pageNumber(c.req.query("page"));
  const account = c.get("accessAccount")!;
  const nonce = crypto.randomUUID();
  c.header("Content-Security-Policy", `default-src 'none'; style-src 'self' 'unsafe-inline'; font-src data:; script-src 'nonce-${nonce}'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'`);
  const q = (c.req.query("q") ?? "").trim().slice(0, 200);
  const requested = c.req.query("role");
  const role = requested === "admin" || requested === "member" ? requested : "all";
  const body = users
    ? usersPanel(await userUsage(c.env.DB, (n - 1) * 25, q, role, c.env.SETTINGS_ADMIN_EMAILS), config, n, q, role)
    : settingsForm(config, loadConfig(c.env, c.req.url), await totalStorageUsed(c.env.DB));
  const notice = c.req.query("saved") ? (users ? "Quota saved." : "Settings saved.") : "";
  return c.html(workspacePage({
    title: users ? "Users" : "Settings",
    email: account.email ?? account.id,
    admin: true,
    logoutUrl: accessLogoutUrl(c.env.CF_ACCESS_TEAM_DOMAIN, config.publicBaseUrl),
    description: users ? "Review storage use and set individual quotas." :
      `Manage uploads and sharing for <strong>${esc(new URL(config.publicBaseUrl).host)}</strong>`,
    action: users ? "" : saveButton,
    body: (notice ? `<p class="notice" role="status">${notice}</p>` : "") + body,
    script: adminControls(nonce),
  }));
});

function quota(raw: unknown, scale: number, ceiling: number) {
  if (raw === "") return null;
  const n = Number(raw) * scale;
  return Number.isSafeInteger(n) && n > 0 && (!ceiling || n <= ceiling) ? n : NaN;
}

settingsRoutes.post(path, async (c) => {
  const base = loadConfig(c.env, c.req.url);
  if (c.req.header("Origin") !== new URL(base.publicBaseUrl).origin) return formError(c, "Forbidden origin", 403);
  const form = await c.req.formData().catch(() => null);
  if (!form) return formError(c, "Invalid form", 400);
  const account = form.get("account");
  if (typeof account === "string") {
    const limits = c.get("config").limits;
    const bytes = quota(form.get("storage"), MB, limits.maxStorageBytes);
    const count = quota(form.get("artifacts"), 1, limits.maxArtifacts);
    if (Number.isNaN(bytes) || Number.isNaN(count)) return formError(c, "Enter positive quotas within the instance limits or leave blank to inherit.", 400);
    const updated = await c.env.DB.prepare("UPDATE accounts SET quota_bytes = ?, quota_artifacts = ? WHERE id = ? RETURNING id")
      .bind(bytes, count, account).first();
    if (!updated) return formError(c, "Unknown account", 404);
    const params = new URLSearchParams({ tab: "users", page: String(pageNumber(c.req.query("page"))), saved: "1" });
    for (const key of ["role", "q"]) {
      const value = c.req.query(key);
      if (value) params.set(key, value.slice(0, 200));
    }
    return c.redirect(path + "?" + params, 303);
  }
  if (form.get("reset") === "true") {
    await saveSettings(c.env.DB, {});
    return c.redirect(path + "?saved=1", 303);
  }
  const allowed = form.getAll("allowed") as Visibility[];
  const defaultVisibility = (form.get("defaultVisibility") ?? base.visibility.defaultVisibility) as Visibility;
  if (!VISIBILITIES.includes(defaultVisibility) || allowed.some(v => !VISIBILITIES.includes(v))) {
    return formError(c, "Invalid visibility", 400);
  }
  const requested: Settings = { allowed, defaultVisibility };
  for (const [key, label, scale, kind] of fields) {
    const input = form.get(key);
    if (input === null) continue;
    const value = Number(input) * scale;
    const days = key.toLowerCase().includes("retention");
    if (typeof input !== "string" || !input.trim() || !Number.isFinite(value) ||
        (!days && !Number.isSafeInteger(value)) || value < 0 || (kind === "positive" && !value)) {
      return formError(c, "Invalid value for " + label, 400);
    }
    if (value !== 0 || kind !== "quota") requested[key] = value;
  }
  const effective = restrictSettings(base, requested);
  if ((allowed.length && !allowed.includes(defaultVisibility)) ||
      effective.visibility.allowed.length !== new Set(allowed).size ||
      (allowed.length && effective.visibility.defaultVisibility !== defaultVisibility) ||
      fields.some(([key]) => requested[key] != null && effective.limits[key] !== requested[key])) {
    return formError(c, "Choose an allowed default and keep all limits within the environment policy.", 400);
  }
  await saveSettings(c.env.DB, requested);
  return c.redirect(path + "?saved=1", 303);
});
