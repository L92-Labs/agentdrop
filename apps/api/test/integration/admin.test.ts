import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { api, fakeAccessJwt, initDevice, uploadArtifact } from "../helpers";

const path = "/dashboard/settings";
const form = (accessJwt: string, values: Record<string, string>) => api(path, {
  method: "POST", redirect: "manual", accessJwt, headers: { Origin: "http://localhost" }, body: new URLSearchParams(values),
});

describe("first admin and account quotas", () => {
  it("pins one verified owner, protects user data and enforces quota updates across devices", async () => {
    const admin = await fakeAccessJwt("first", "first@test.com");
    const other = await fakeAccessJwt("second", "second@test.com");
    const page = await api(path, { accessJwt: admin });
    expect(page.status).toBe(200);
    expect(await page.text()).not.toContain("<script>");
    expect((await api(path + "?tab=users", { accessJwt: other })).status).toBe(403);
    expect((await form(other, { reset: "true" })).status).toBe(403);
    const users = await api(path + "?tab=users", { accessJwt: admin });
    expect(await users.text()).toContain("second@test.com");
    const row = await env.DB.prepare("SELECT id FROM accounts WHERE access_sub = 'second'").first<{id: string}>();
    const account = row!.id;
    expect((await form(admin, { account, storage: "99999", artifacts: "1" })).status).toBe(400);
    expect((await form(admin, { account, storage: "2", artifacts: "1" })).status).toBe(303);
    const phones = [await initDevice(), await initDevice()];
    for (const { token } of phones) {
      const start = await api("/api/v1/link/start", { method: "POST", token });
      const { link_code } = await start.json() as { link_code: string };
      await api("/link/" + link_code, { method: "POST", accessJwt: other });
      const status = await api("/api/v1/device/status", { token });
      expect(await status.json()).toMatchObject({ limits: { max_bytes_storage: 2097152, max_artifacts: 1 } });
    }
    await uploadArtifact(phones[0].token);
    const data = new FormData();
    data.append("file", new File(["test"], "test.txt", { type: "text/plain" }));
    const denied = await api("/api/v1/artifacts", { method: "POST", token: phones[1].token, body: data });
    expect(denied.status).toBe(413);
    expect((await form(admin, { account, storage: "", artifacts: "" })).status).toBe(303);
    await uploadArtifact(phones[1].token);
    const policy = { allowed: "private", defaultVisibility: "private", maxFileBytes: "1",
      maxStorageBytes: "5", maxTotalStorageBytes: "20", uploadsPerHour: "0",
      uploadsPerDayVerified: "2", uploadsPerDayLinked: "10" };
    expect((await form(admin, { ...policy, uploadsPerHour: "99999" })).status).toBe(400);
    expect((await form(admin, policy)).status).toBe(303);
    const status = await api("/api/v1/device/status", { token: phones[0].token });
    expect(await status.json()).toMatchObject({ limits: { max_bytes_per_file: 1048576, max_bytes_storage: 5242880 }, rate_limit: { limit: 10 } });
    expect((await uploadArtifact(phones[0].token)).visibility).toBe("private");
    const blocked = await api("/api/v1/artifacts", { method: "POST", token: (await initDevice()).token, body: data });
    expect(blocked.status).toBe(429);
    expect((await form(admin, { reset: "true" })).status).toBe(303);
  });
});
