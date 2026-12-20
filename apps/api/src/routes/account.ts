import { languageFor } from "../lib/i18n";
import { changeExpiry } from "../lib/tags";
import { Hono, type Context } from "hono";
import { accessLogoutUrl } from "../lib/access";
import { accountUsage, artifactUrls, formatBytes } from "../lib/device";
import { browseArtifacts } from "../lib/dashboard";
import { formatExpiresIn, resolvePatchExpires } from "../lib/expiry";
import { isAdmin } from "../lib/admin";
import { iso } from "../lib/ids";
import { mintShareToken } from "../lib/upload";
import { formError, pageDashboard, pageError, type DashboardDevice } from "../lib/ui";
import { pageDevices } from "../lib/ui-devices";
import type { SqlDatabase } from "../ports";
import type { AppContext } from "../middleware";

export const accountRoutes = new Hono<AppContext>();

function requireAccount(c: Context<AppContext>) {
  if (!c.get("config").accessEnabled) {
    return c.html(
      pageError(
        "Dashboard not enabled",
        "This instance has no account login. The operator can enable it with Cloudflare Access or Google IAP (see docs/SELF_HOSTING.md).",
        404, false, languageFor(c),
      ),
      404,
    );
  }
  if (!c.get("accessAccount")) return formError(c, "Sign in through the configured identity provider", 401);
  c.header("Cache-Control", "private, no-store");
  return null;
}

const listDevices = (db: SqlDatabase, accountId: string) => db.prepare(
  "SELECT id, label FROM devices WHERE account_id = ? AND revoked_at IS NULL ORDER BY created_at DESC",
).bind(accountId).all<DashboardDevice>();

accountRoutes.get("/dashboard/devices", async (c) => {
  const denied = requireAccount(c);
  if (denied) return denied;
  const account = c.get("accessAccount")!;
  const { limits, publicBaseUrl: base } = c.get("config");
  const [devices, admin] = await Promise.all([listDevices(c.env.DB, account.id), isAdmin(c.env, account)]);
  return c.html(pageDevices(account.email ?? account.id, devices.results ?? [], {
    lang: languageFor(c),
    logoutUrl: accessLogoutUrl(c.env.CF_ACCESS_TEAM_DOMAIN, base),
    maxFileLabel: formatBytes(limits.maxFileBytes),
    settings: admin,
  }));
});

accountRoutes.get("/dashboard", async (c) => {
  const denied = requireAccount(c);
  if (denied) return denied;
  const account = c.get("accessAccount")!;
  const { limits, publicBaseUrl: base } = c.get("config");
  const [deviceCount, { artifacts, browse, used }, admin] = await Promise.all([
    c.env.DB.prepare(
      "SELECT COUNT(*) AS total FROM devices WHERE account_id = ? AND revoked_at IS NULL",
    ).bind(account.id).first<{ total: number }>(),
    browseArtifacts(c.env.DB, account.id, base, new URL(c.req.url).searchParams),
    isAdmin(c.env, account),
  ]);

  return c.html(
    pageDashboard(
      account.email ?? account.id,
      deviceCount?.total ?? 0,
      artifacts,
      {
        used,
        max: limits.maxStorageBytes,
        usedLabel: formatBytes(used),
        maxLabel: limits.maxStorageBytes ? formatBytes(limits.maxStorageBytes) : "unlimited",
      },
      {
        lang: languageFor(c), browse,
        logoutUrl: accessLogoutUrl(c.env.CF_ACCESS_TEAM_DOMAIN, base),
        settings: admin,
      },
    ),
  );
});

accountRoutes.get("/api/v1/account", async (c) => {
  const account = c.get("accessAccount");
  if (!account) return c.json({ error: "access_required" }, 401);

  const devices = await c.env.DB.prepare(
    "SELECT id, label, created_at FROM devices WHERE account_id = ? AND revoked_at IS NULL",
  )
    .bind(account.id)
    .all();

  const artifacts = await c.env.DB.prepare(
    "SELECT id, filename, mime, visibility, expires_at, size_bytes FROM artifacts WHERE account_id = ? AND expires_at > ?",
  )
    .bind(account.id, Date.now())
    .all();

  const usage = await accountUsage(c.env.DB, account.id);
  const limits = c.get("config").limits;

  return c.json({
    account,
    devices: devices.results ?? [],
    artifacts: artifacts.results ?? [],
    limits: {
      max_bytes_per_file: limits.maxFileBytes,
      max_bytes_storage: limits.maxStorageBytes,
      max_artifacts: limits.maxArtifacts,
    },
    storage: {
      used_bytes: usage.bytes,
      max_bytes: limits.maxStorageBytes,
      artifacts: usage.count,
      max_artifacts: limits.maxArtifacts,
    },
  });
});

/** Browser delete under /dashboard so Cloudflare Access injects the JWT. */
accountRoutes.delete("/dashboard/artifacts/:id", async (c) => {
  const account = c.get("accessAccount");
  if (!account) return c.json({ error: "access_required" }, 401);

  const id = c.req.param("id");
  const row = await c.env.DB.prepare(
    "SELECT r2_key, account_id FROM artifacts WHERE id = ?",
  )
    .bind(id)
    .first<{ r2_key: string; account_id: string | null }>();

  if (!row || row.account_id !== account.id) {
    return c.json({ error: "not_found" }, 404);
  }

  await c.env.DATA.delete(row.r2_key);
  await c.env.DB.prepare("DELETE FROM artifacts WHERE id = ?").bind(id).run();
  return c.json({ ok: true, id });
});

accountRoutes.delete("/dashboard/devices/:id", async (c) => {
  const account = c.get("accessAccount");
  if (!account) return c.json({ error: "access_required" }, 401);

  const id = c.req.param("id");
  const row = await c.env.DB.prepare(
    "SELECT id, account_id FROM devices WHERE id = ?",
  )
    .bind(id)
    .first<{ id: string; account_id: string | null }>();

  if (!row || row.account_id !== account.id) {
    return c.json({ error: "not_found" }, 404);
  }

  await c.env.DB.prepare(
    "UPDATE devices SET revoked_at = ?, token_hash = ? WHERE id = ?",
  )
    .bind(Date.now(), `revoked:${id}:${Date.now()}`, id)
    .run();

  return c.json({ ok: true, id, revoked: true });
});

async function dashboardOwnedArtifact(c: {
  env: { DB: SqlDatabase };
  get: (k: "accessAccount") => { id: string; email: string | null } | null;
  req: { param: (k: string) => string };
}) {
  const account = c.get("accessAccount");
  if (!account) return { error: "access_required" as const, status: 401 as const };
  const id = c.req.param("id");
  const art = await c.env.DB.prepare(
    "SELECT id, filename, visibility, share_token, account_id FROM artifacts WHERE id = ?",
  )
    .bind(id)
    .first<{
      id: string;
      filename: string;
      visibility: string;
      share_token: string | null;
      account_id: string | null;
    }>();
  if (!art || art.account_id !== account.id) {
    return { error: "not_found" as const, status: 404 as const };
  }
  return { account, art };
}

accountRoutes.post("/dashboard/artifacts/:id/share/rotate", async (c) => {
  const loaded = await dashboardOwnedArtifact(c);
  if ("error" in loaded) return c.json({ error: loaded.error }, loaded.status);
  const { art } = loaded;
  if (art.visibility !== "secret") {
    return c.json({ error: "not_secret" }, 400);
  }
  const shareToken = mintShareToken("secret");
  await c.env.DB.prepare("UPDATE artifacts SET share_token = ? WHERE id = ?")
    .bind(shareToken, art.id)
    .run();
  const urls = artifactUrls(c.get("config").publicBaseUrl, art.id, art.filename, { shareToken });
  return c.json({ ok: true, id: art.id, visibility: "secret", share_token: shareToken, ...urls });
});

accountRoutes.post("/dashboard/artifacts/:id/share/revoke", async (c) => {
  const loaded = await dashboardOwnedArtifact(c);
  if ("error" in loaded) return c.json({ error: loaded.error }, loaded.status);
  const { art } = loaded;
  await c.env.DB.prepare(
    "UPDATE artifacts SET visibility = 'private', share_token = NULL WHERE id = ?",
  )
    .bind(art.id)
    .run();
  const urls = artifactUrls(c.get("config").publicBaseUrl, art.id, art.filename, {
    shareToken: null,
  });
  return c.json({ ok: true, id: art.id, visibility: "private", share_token: null, ...urls });
});

accountRoutes.patch("/dashboard/artifacts/:id", async (c) => {
  const loaded = await dashboardOwnedArtifact(c);
  if ("error" in loaded) return c.json({ error: loaded.error }, loaded.status);
  const { art } = loaded;

  const body = (await c.req.json().catch(() => null)) as { expires?: string } | null;
  const resolved = resolvePatchExpires(body?.expires, Date.now(), c.get("config").limits.maxRetentionDays);
  if (!resolved.ok) {
    return c.json(
      { error: resolved.error, hint: 'Pass expires as "24h", "7d", "30d", or "now"' },
      400,
    );
  }

  if (!await changeExpiry(c.env.DB, art.id, resolved.expiresAt)) return c.json({ error: "retention_limit" }, 400);

  const shareToken = art.visibility === "secret" ? art.share_token : null;
  const urls = artifactUrls(c.get("config").publicBaseUrl, art.id, art.filename, { shareToken });
  return c.json({
    ok: true,
    id: art.id,
    expires_at: iso(resolved.expiresAt),
    expires_in: formatExpiresIn(resolved.expiresAt),
    ...urls,
  });
});
