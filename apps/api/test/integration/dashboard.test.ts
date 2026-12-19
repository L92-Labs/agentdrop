import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { api, fakeAccessJwt, initDevice, uploadArtifact } from "../helpers";

async function dashboard(accessJwt: string, query: string) {
  const res = await api(`/dashboard?${query}`, { accessJwt, headers: { Accept: "text/html" } });
  expect(res.status).toBe(200);
  return res.text();
}

describe("artifact browser", () => {
  it("searches all active account files, preserves filters and clamps stale page numbers", async () => {
    const { token, deviceId } = await initDevice();
    const start = await api("/api/v1/link/start", { method: "POST", token });
    const { link_code } = await start.json() as { link_code: string };
    const jwt = await fakeAccessJwt("browser-owner", "browse@test.com");
    await api(`/link/${link_code}`, { method: "POST", accessJwt: jwt });
    await uploadArtifact(token, { filename: "other.png", title: "100%_ready", visibility: "public" });
    const now = Date.now();
    await env.DB.prepare(
      `WITH RECURSIVE seq(n) AS (VALUES(0) UNION ALL SELECT n + 1 FROM seq WHERE n < 201)
       INSERT INTO artifacts (id, device_id, account_id, filename, mime, size_bytes, r2_key, visibility, expires_at, created_at)
       SELECT 'browse_' || n, devices.id, devices.account_id, 'report-' || n || '.txt', 'text/plain',
              n, 'key_' || n, 'private', ? + n * 60000, ? + n
       FROM seq CROSS JOIN devices WHERE devices.id = ?`,
    ).bind(now, now, deviceId).run();

    const query = "q=REPORT-&visibility=private&sort=size";
    const first = await dashboard(jwt, query);
    expect(first).toContain("1–24 of 201");
    expect(first).toContain('class="stat-value">202<');
    expect(first).toContain("q=REPORT-&amp;visibility=private&amp;sort=size&amp;page=2");
    expect(first).toContain('class="artifact-size">201 B');
    expect(first.indexOf("report-201.txt")).toBeLessThan(first.indexOf("report-200.txt"));
    expect(first).not.toContain("other.png");
    const last = await dashboard(jwt, query + "&page=999");
    expect(last).toContain("193–201 of 201");
    expect(last).toContain("report-1.txt");
    expect(last).not.toContain("report-0.txt");
    expect(last).toContain('rel="prev"');
    expect(last).not.toContain('rel="next"');

    const early = await dashboard(jwt, "visibility=private&sort=expiry&page=-2");
    expect(early).toContain("report-1.txt");
    expect(early).not.toContain("report-201.txt");
    const oldest = await dashboard(jwt, "visibility=private&sort=oldest");
    expect(oldest).toContain("report-1.txt");
    expect(oldest).not.toContain("report-201.txt");
    const byName = await dashboard(jwt, "visibility=private&sort=name");
    expect(byName.indexOf("report-100.txt")).toBeLessThan(byName.indexOf("report-11.txt"));
    expect(byName).toContain('aria-label="Lifetime remaining"');
    const title = await dashboard(jwt, "q=100%25_Ready");
    expect(title).toContain("1–1 of 1");
    expect(title).toContain("other.png");
    expect(await dashboard(jwt, "q=%25")).toContain("1–1 of 1");
    const stranger = await fakeAccessJwt("browse-other", "other@test.com");
    const empty = await dashboard(stranger, query);
    expect(empty).toContain("No matching artifacts");
    expect(empty).not.toContain("report-201.txt");
  });

  it("escapes search input and safely defaults unknown options", async () => {
    const jwt = await fakeAccessJwt("browse-empty", "empty@test.com");
    const html = await dashboard(jwt, "q=%22%3E%3Cbad%3E&visibility=bad&sort=constructor&page=NaN");
    expect(html).toContain('value="&quot;&gt;&lt;bad&gt;"');
    expect(html).toContain('value="newest" selected');
    expect(html).toContain('value="all" selected');
    expect(html).toContain('href="/dashboard">clear filters');
  });
});
