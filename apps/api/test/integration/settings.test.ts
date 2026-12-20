import { createExecutionContext, env, waitOnExecutionContext } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { api } from "../helpers";
import worker from "../../src/index";
import { loadConfig } from "../../src/config";
import { readSettings, restrictSettings } from "../../src/lib/instance-settings";

const adminEmail = "admin@example.test";
const path = "/dashboard/settings";
const origin = "http://drop.test";
async function request(init: RequestInit = {}, options: { admin?: boolean; enabled?: boolean } = {}) {
  const context = createExecutionContext();
  const response = await worker.fetch(new Request(origin + path, init), {
    ...env,
    PUBLIC_BASE_URL: origin,
    SETTINGS_ADMIN_EMAILS: options.enabled === false ? "" : adminEmail,
    VERIFY_PROXY_IDENTITY: (token: string | undefined) => Promise.resolve(token === "test-assertion"
      ? { subject: "iap:test", email: options.admin === false ? "visitor@example.test" : adminEmail } : null),
  } as never, context);
  await waitOnExecutionContext(context);
  return response;
}

const assertion = { "X-Goog-IAP-JWT-Assertion": "test-assertion" };
function post(body: URLSearchParams, source = origin) {
  return request({ method: "POST", headers: { ...assertion, Origin: source }, body });
}

describe("deployment settings", () => {
  it("uses the first verified identity unless an explicit allowlist overrides it", async () => {
    expect((await request()).status).toBe(401);
    expect((await request({ headers: assertion }, { admin: false })).status).toBe(403);
    expect((await request({ headers: assertion }, { enabled: false })).status).toBe(200);
  });

  it("never falls back to a more public default after the environment tightens", () => {
    const config = loadConfig({ ...env, DEFAULT_VISIBILITY: "private" });
    const updated = restrictSettings(config, { allowed: ["public"], defaultVisibility: "public" });
    expect(updated.visibility.defaultVisibility).toBe("private");
  });

  it("persists narrower settings and can reset them", async () => {
    const input = new URLSearchParams({
      allowed: "secret", defaultVisibility: "secret", maxArtifacts: "5", maxFileBytes: "12",
      retentionDays: "1", retentionDaysLinked: "2", maxRetentionDays: "10",
    });
    expect((await post(input, "http://other.test")).status).toBe(403);
    expect((await post(input)).status).toBe(303);
    const effective = restrictSettings(loadConfig(env), await readSettings(env.DB));
    expect(effective.visibility).toEqual({ allowed: ["secret"], defaultVisibility: "secret" });
    expect(effective.limits).toMatchObject({ maxArtifacts: 5, retentionDays: 1, retentionDaysLinked: 2, maxRetentionDays: 10 });
    for (const [lang, labels] of [
      ["en", ["12 MB per file", "1 day by default", "2 days when linked", "Up to 10 days"]],
      ["fr", ["12 Mo par fichier", "1 jour par défaut", "2 jours si associé", "Jusqu’à 10 jours"]],
      ["zh-TW", ["每個檔案 12 MB", "預設 1 天", "已連結裝置 2 天", "最長 10 天"]],
    ] as const) {
      const home = await (await api(`/?lang=${lang}`)).text();
      for (const label of labels) expect(home).toContain(`<li>${label}</li>`);
    }
    const page = await request({ headers: assertion });
    expect(page.headers.get("Cache-Control")).toContain("no-store");
    expect(await page.text()).toContain("Artifact settings");
    input.set("maxArtifacts", "100000000");
    expect((await post(input)).status).toBe(400);
    input.set("defaultVisibility", "typo");
    expect((await post(input)).status).toBe(400);
    expect((await post(new URLSearchParams({ reset: "true" }))).status).toBe(303);
    expect(await readSettings(env.DB)).toEqual({});
  });
});
