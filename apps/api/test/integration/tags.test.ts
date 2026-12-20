import { expect, it } from "vitest";
import { api, fakeAccessJwt, initDevice } from "../helpers";

it("discovers owner tags, filters by intersection and distinguishes a default from a hard deadline", async () => {
  const accessJwt = await fakeAccessJwt();
  const { token } = await initDevice();
  const start = await api("/api/v1/link/start", { method: "POST", token });
  const { link_code } = await start.json() as { link_code: string };
  await api("/link/" + link_code, { method: "POST", accessJwt });
  const save = (tagRules: string, flags = {}) => api("/dashboard/settings", {
    method: "POST", accessJwt, headers: { Origin: "http://localhost" }, redirect: "manual",
    body: new URLSearchParams({ allowed: "public", defaultVisibility: "public", tagRules, ...flags }),
  });
  const upload = (tags: string[], expires?: string) => {
    const body = new FormData();
    body.set("file", new File(["test"], "report.txt", { type: "text/plain" }));
    for (const tag of tags) body.append("tag", tag);
    if (expires) body.set("expires", expires);
    return api("/api/v1/artifacts", { token, method: "POST", body });
  };
  const days = (date: string) => Math.round((Date.parse(date) - Date.now()) / 86400000);
  expect((await save("bad value")).status).toBe(400);
  expect((await save("type=report 2d\nstage=draft 1d")).status).toBe(303);
  expect((await upload(["type=report", "type=other"])).status).toBe(400);
  const first = await upload(["project=台灣", "type=report", "stage=draft"]);
  expect(first.status).toBe(200);
  expect(days((await first.json() as { expires_at: string }).expires_at)).toBe(1);
  const override = await upload(["type=report"], "5d");
  expect(days((await override.json() as { expires_at: string }).expires_at)).toBe(5);
  const catalog = await api("/api/v1/tags", { token });
  expect(await catalog.json()).toMatchObject({ tags: ["project=台灣", "stage=draft", "type=report"], approved_only: false });
  const other = await api("/api/v1/tags", { token: (await initDevice()).token });
  expect(await other.text()).not.toContain("台灣");
  const page = await api("/dashboard?tag=type%3Dreport&tag=project%3D台灣", { accessJwt });
  expect(await page.text()).toContain("1–1 of 1");
  expect((await save("type=report 2d", { hardLimit: "on", approvedOnly: "on" })).status).toBe(303);
  expect((await upload(["project=other"])).status).toBe(400);
  const locked = await upload(["type=report"], "5d");
  const item = await locked.json() as { id: string; expires_at: string };
  expect(days(item.expires_at)).toBe(2);
  const patch = (expires: string) => api("/api/v1/artifacts/" + item.id, {
    token, method: "PATCH", body: JSON.stringify({ expires }), headers: { "Content-Type": "application/json" },
  });
  expect((await patch("5d")).status).toBe(400);
  expect((await patch("24h")).status).toBe(200);
});
