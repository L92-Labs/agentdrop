import { describe, expect, it } from "vitest";
import { api, fakeAccessJwt, initDevice } from "../helpers";

async function link(sub: string, email: string) {
  const { token, deviceId } = await initDevice();
  const start = await api("/api/v1/link/start", { method: "POST", token });
  const { link_code } = await start.json() as { link_code: string };
  const accessJwt = await fakeAccessJwt(sub, email);
  await api(`/link/${link_code}`, { method: "POST", accessJwt });
  return { accessJwt, deviceId };
}

describe("/dashboard/devices", () => {
  it("requires sign-in and is never cached", async () => {
    const res = await api("/dashboard/devices", { headers: { Accept: "text/html" } });
    expect(res.status).toBe(401);
    const { accessJwt } = await link("dev-owner-0", "dev0@test.com");
    const ok = await api("/dashboard/devices", { accessJwt, headers: { Accept: "text/html" } });
    expect(ok.status).toBe(200);
    expect(ok.headers.get("Cache-Control")).toContain("no-store");
  });

  it("lists only the caller's devices and moves them off the artifacts page", async () => {
    const mine = await link("dev-owner-1", "dev1@test.com");
    const other = await link("dev-owner-2", "dev2@test.com");
    const page = await (await api("/dashboard/devices", { accessJwt: mine.accessJwt })).text();
    expect(page).toContain(`data-device-id="${mine.deviceId}"`);
    expect(page).not.toContain(other.deviceId);
    const artifacts = await (await api("/dashboard", { accessJwt: mine.accessJwt })).text();
    expect(artifacts).not.toContain(mine.deviceId);
    expect(artifacts).toContain('href="/dashboard/devices"');
  });

  it("revoked devices disappear from the page", async () => {
    const { accessJwt, deviceId } = await link("dev-owner-3", "dev3@test.com");
    const res = await api(`/dashboard/devices/${deviceId}`, { method: "DELETE", accessJwt, headers: { Origin: "http://localhost" } });
    expect(res.status).toBe(200);
    const page = await (await api("/dashboard/devices", { accessJwt })).text();
    expect(page).not.toContain(deviceId);
    expect(page).toContain("No linked devices yet.");
  });
});
