import { Hono } from "hono";
import type { AppContext } from "../middleware";
import { loadConfig } from "../config";
import { isAdmin, userUsage } from "../lib/admin";
import { fields, MB, restrictSettings, saveSettings, type Settings } from "../lib/instance-settings";
import { adminPage, settingsForm, settingsPath as path, usersPanel } from "../lib/ui-admin";
import { VISIBILITIES, type Visibility } from "../shared";

export const settingsRoutes = new Hono<AppContext>();

settingsRoutes.use(path, async (c, next) => {
  c.header("Cache-Control", "no-store");
  c.header("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; img-src data:; form-action 'self'; frame-ancestors 'none'; base-uri 'none'");
  if (!await isAdmin(c.env, c.get("accessAccount"))) return c.text("Forbidden", 403);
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
  const body = users
    ? usersPanel(await userUsage(c.env.DB, (n - 1) * 25), config, c.env.SETTINGS_ADMIN_EMAILS, n)
    : settingsForm(config, loadConfig(c.env, c.req.url));
  const notice = c.req.query("saved") ? (users ? "Quota saved." : "Settings saved.") : "";
  return c.html(adminPage(body, users, notice));
});

function quota(raw: unknown, scale: number, ceiling: number) {
  if (raw === "") return null;
  const n = Number(raw) * scale;
  return Number.isSafeInteger(n) && n > 0 && (!ceiling || n <= ceiling) ? n : NaN;
}

settingsRoutes.post(path, async (c) => {
  const base = loadConfig(c.env, c.req.url);
  if (c.req.header("Origin") !== new URL(base.publicBaseUrl).origin) return c.text("Forbidden origin", 403);
  const form = await c.req.formData().catch(() => null);
  if (!form) return c.text("Invalid form", 400);
  const account = form.get("account");
  if (typeof account === "string") {
    const limits = c.get("config").limits;
    const bytes = quota(form.get("storage"), MB, limits.maxStorageBytes);
    const count = quota(form.get("artifacts"), 1, limits.maxArtifacts);
    if (Number.isNaN(bytes) || Number.isNaN(count)) return c.text("Enter positive quotas within the instance limits or leave blank to inherit.", 400);
    const updated = await c.env.DB.prepare("UPDATE accounts SET quota_bytes = ?, quota_artifacts = ? WHERE id = ? RETURNING id")
      .bind(bytes, count, account).first();
    if (!updated) return c.text("Unknown account", 404);
    return c.redirect(`${path}?tab=users&page=${pageNumber(c.req.query("page"))}&saved=1`, 303);
  }
  if (form.get("reset") === "true") {
    await saveSettings(c.env.DB, {});
    return c.redirect(path + "?saved=1", 303);
  }
  const allowed = form.getAll("allowed") as Visibility[];
  const defaultVisibility = (form.get("defaultVisibility") ?? base.visibility.defaultVisibility) as Visibility;
  if (!VISIBILITIES.includes(defaultVisibility) || allowed.some(v => !VISIBILITIES.includes(v))) {
    return c.text("Invalid visibility", 400);
  }
  const requested: Settings = { allowed, defaultVisibility };
  for (const [key, label, scale, kind] of fields) {
    const input = form.get(key);
    if (input === null) continue;
    const value = Number(input) * scale;
    const days = key.toLowerCase().includes("retention");
    if (typeof input !== "string" || !input.trim() || !Number.isFinite(value) ||
        (!days && !Number.isSafeInteger(value)) || value < 0 || (kind === "positive" && !value)) {
      return c.text("Invalid value for " + label, 400);
    }
    if (value !== 0 || kind !== "quota") requested[key] = value;
  }
  const effective = restrictSettings(base, requested);
  if ((allowed.length && !allowed.includes(defaultVisibility)) ||
      effective.visibility.allowed.length !== new Set(allowed).size ||
      (allowed.length && effective.visibility.defaultVisibility !== defaultVisibility) ||
      fields.some(([key]) => requested[key] != null && effective.limits[key] !== requested[key])) {
    return c.text("Choose an allowed default and keep all limits within the environment policy.", 400);
  }
  await saveSettings(c.env.DB, requested);
  return c.redirect(path + "?saved=1", 303);
});
