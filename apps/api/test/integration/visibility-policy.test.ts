import { createExecutionContext, env, waitOnExecutionContext } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import worker from "../../src/index";
import { initDevice, tinyPng } from "../helpers";

/** Call the Worker with env overrides (instance configuration), as in instance-config.test.ts. */
async function call(path: string, overrides: Record<string, string>, init: RequestInit = {}) {
  const ctx = createExecutionContext();
  const res = await worker.fetch(new Request(`http://drop.test${path}`, init), { ...env, ...overrides } as never, ctx);
  await waitOnExecutionContext(ctx);
  return res;
}

async function upload(token: string, overrides: Record<string, string>, visibility?: string) {
  const form = new FormData();
  form.append("file", new Blob([tinyPng()], { type: "image/png" }), "v.png");
  if (visibility !== undefined) form.append("visibility", visibility);
  return call("/api/v1/artifacts", overrides, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
}

describe("visibility policy (instance configuration)", () => {
  it("rejects incorrect and malformed multipart content", async () => {
    const { token } = await initDevice();
    for (const [type, status] of [["application/json", 415], ["multipart/form-data", 400]] as const) {
      const response = await call("/api/v1/artifacts", {}, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": type },
        body: "{}",
      });
      expect(response.status).toBe(status);
    }
  });

  it("blocks publication when the allow-list is invalid", async () => {
    const { token } = await initDevice();
    const response = await upload(token, { ALLOWED_VISIBILITIES: "publc" });
    expect(response.status).toBe(403);
  });
  it("DEFAULT_VISIBILITY applies when an upload names none", async () => {
    // Without Access, secret links need no account, so an unlinked device can use the default.
    const { token } = await initDevice();
    const res = await upload(token, { DEFAULT_VISIBILITY: "secret", CF_ACCESS_TEAM_DOMAIN: "", CF_ACCESS_AUD: "" });
    expect(res.status).toBe(200);
    const json = (await res.json()) as { visibility: string; url: string };
    expect(json.visibility).toBe("secret");
    expect(json.url).toMatch(/\?s=sec_/);
  });

  it("an explicit visibility still wins over the default", async () => {
    const { token } = await initDevice();
    const res = await upload(token, { DEFAULT_VISIBILITY: "secret" }, "public");
    expect(((await res.json()) as { visibility: string }).visibility).toBe("public");
  });

  it("ALLOWED_VISIBILITIES rejects an explicit visibility outside the list", async () => {
    const { token } = await initDevice();
    const res = await upload(token, { ALLOWED_VISIBILITIES: "public" }, "secret");
    expect(res.status).toBe(403);
    expect(((await res.json()) as { error: string }).error).toBe("visibility_not_allowed");
  });

  it("a default an unlinked device cannot use is refused, not published", async () => {
    const { token } = await initDevice();
    const res = await upload(token, { DEFAULT_VISIBILITY: "private" });
    expect(res.status).toBe(403);
    expect(((await res.json()) as { error: string }).error).toBe("private_requires_claimed_device");
  });

  it("the same policy applies to multipart starts", async () => {
    const { token } = await initDevice();
    const res = await call(
      "/api/v1/artifacts/multipart",
      { ALLOWED_VISIBILITIES: "public" },
      {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ filename: "big.bin", size_bytes: 1024, visibility: "secret" }),
      },
    );
    expect(res.status).toBe(403);
    expect(((await res.json()) as { error: string }).error).toBe("visibility_not_allowed");
  });
});
