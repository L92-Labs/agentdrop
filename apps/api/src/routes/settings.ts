import { Hono } from "hono";
import type { AppContext } from "../middleware";
import { loadConfig } from "../config";
import { restrictSettings, saveSettings, settingsAdminEmails } from "../lib/instance-settings";
import { VISIBILITIES, type Visibility } from "../shared";

export const settingsRoutes = new Hono<AppContext>();
const path = "/dashboard/settings";

settingsRoutes.use(path, async (c, next) => {
  const admins = settingsAdminEmails(c.env.SETTINGS_ADMIN_EMAILS);
  if (!admins.length) return c.text("Settings disabled", 404);
  const email = c.get("accessAccount")?.email?.toLowerCase();
  if (!email || !admins.includes(email)) return c.text("Forbidden", 403);
  c.header("Cache-Control", "no-store");
  return next();
});

settingsRoutes.get(path, async (c) => {
  const config = c.get("config");
  const allowed = config.visibility.allowed;
  const defaultOptions = VISIBILITIES.map((v) =>
    `<option value="${v}"${config.visibility.defaultVisibility === v ? " selected" : ""}>${v}</option>`).join("");
  const allowedOptions = VISIBILITIES.map((v) =>
    `<label><input type="checkbox" name="allowed" value="${v}"${allowed.includes(v) ? " checked" : ""}> ${v}</label>`).join(" ");
  c.header("Content-Security-Policy", "default-src 'none'; form-action 'self'; frame-ancestors 'none'");
  return c.html(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Artifact settings</title>
    <main><h1>Artifact settings</h1><p>Instance settings can tighten the environment policy.</p><form method="post">
    <p><label>Default visibility <select name="defaultVisibility">${defaultOptions}</select></label></p>
    <fieldset><legend>Allowed visibility</legend>${allowedOptions}</fieldset>
    <p><label>Maximum artifacts per owner <input name="maxArtifacts" type="number" min="0" value="${config.limits.maxArtifacts}"></label> (0 uses the environment limit)</p>
    <p><label>Default retention in days <input name="retentionDays" type="number" min="1" value="${Math.floor(config.limits.retentionDays)}"></label></p>
    <p><label>Default retention for linked devices <input name="retentionDaysLinked" type="number" min="1" value="${Math.floor(config.limits.retentionDaysLinked)}"></label></p>
    <p><label>Maximum retention in days <input name="maxRetentionDays" type="number" min="1" value="${Math.floor(config.limits.maxRetentionDays)}"></label></p>
    <button>Save settings</button> <button name="reset" value="true">Reset to environment</button>
    </form><p><a href="/dashboard">Back to dashboard</a></p></main></html>`);
});

settingsRoutes.post(path, async (c) => {
  const base = loadConfig(c.env, c.req.url);
  if (c.req.header("Origin") !== new URL(base.publicBaseUrl).origin) return c.text("Forbidden origin", 403);
  const form = await c.req.formData().catch(() => null);
  if (!form) return c.text("Invalid form", 400);
  if (form.get("reset") === "true") {
    await saveSettings(c.env.DB, {});
    return c.redirect(path, 303);
  }
  const allowed = form.getAll("allowed") as Visibility[];
  const defaultVisibility = form.get("defaultVisibility") as Visibility;
  const maxArtifacts = Number(form.get("maxArtifacts"));
  const retentionDays = Number(form.get("retentionDays"));
  const retentionDaysLinked = Number(form.get("retentionDaysLinked"));
  const maxRetentionDays = Number(form.get("maxRetentionDays"));
  if (!VISIBILITIES.includes(defaultVisibility) || allowed.some((v) => !VISIBILITIES.includes(v)) ||
    !Number.isSafeInteger(maxArtifacts) || maxArtifacts < 0 ||
    [retentionDays, retentionDaysLinked, maxRetentionDays].some((n) => !Number.isSafeInteger(n) || n < 1)) {
    return c.text("Invalid settings", 400);
  }
  const requested = { allowed, defaultVisibility, maxArtifacts, retentionDays, retentionDaysLinked, maxRetentionDays };
  const effective = restrictSettings(base, requested);
  if (effective.visibility.allowed.length !== new Set(allowed).size ||
      (allowed.length && effective.visibility.defaultVisibility !== defaultVisibility) ||
      (maxArtifacts !== 0 && effective.limits.maxArtifacts !== maxArtifacts) ||
      effective.limits.retentionDays !== retentionDays || effective.limits.retentionDaysLinked !== retentionDaysLinked ||
      effective.limits.maxRetentionDays !== maxRetentionDays) {
    return c.text("Settings exceed the environment policy", 400);
  }
  await saveSettings(c.env.DB, requested);
  return c.redirect(path, 303);
});
