import { describe, expect, it } from "vitest";
import { api } from "../helpers";

describe("HTML pages", () => {
  it("keeps the shared design on browser errors and plain text for scripts", async () => {
    const browser = await api("/dashboard/settings", { headers: { Accept: "text/html" } });
    expect(browser.status).toBe(403);
    expect(await browser.text()).toContain('href="/assets/workspace-fonts-v1.css"');
    expect(await (await api("/dashboard/settings")).text()).toBe("Forbidden");
  });

  it("uses browser language on Home and allows explicit overrides", async () => {
    const headers = { "Accept-Language": "fr-FR, en;q=0.8" };
    const fr = await api("/", { headers });
    expect(fr.headers.get("vary")).toContain("Accept-Language");
    expect(await fr.text()).toContain("L’IA envoie.");
    expect(await (await api("/?lang=zh-TW", { headers })).text()).toContain("你來驗收。");
    expect(await (await api("/?lang=en", { headers })).text()).toContain("Your AI agent");
  });

  it("localizes the skill setup card and pathways on Home", async () => {
    for (const [lang, copyLabel, more, paths] of [
      ["en", "Copy skill setup", "Show the full prompt", "Three ways in"],
      ["fr", "Copier la configuration", "Afficher l’instruction complète", "Trois façons de se connecter"],
      ["zh-TW", "複製技能設定", "顯示完整提示詞", "三種連接方式"],
    ]) {
      const html = await (await api(`/?lang=${lang}`)).text();
      expect(html).toContain(`>${copyLabel}</button>`);
      expect(html).toContain(`<summary>${more}</summary>`);
      expect(html.indexOf('id="setup"')).toBeLessThan(html.indexOf(paths));
    }
  });

  it("GET / returns landing HTML", async () => {
    const res = await api("/", { headers: { Accept: "text/html" } });
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain("agentdrop");
    expect(html).toContain("Set up this machine");
    expect(html).toContain('href="/demo">Try the demo</a>');
  });

  it("GET /demo serves a built-in sample and expiry controls without artifact links", async () => {
    const res = await api("/demo");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/html");
    const html = await res.text();
    expect(html).toContain("release-notes.md");
    expect(html).toContain("The export is ready for review.");
    expect(html).toContain('<option selected>24 hours</option>');
    expect(html).toContain("Preview share");
    expect(html).toContain("Simulate expiry");
    expect(html).toContain("Link expired");
    expect(html).not.toMatch(/(?:href|src)="\/(?:a|r)\//);
    expect(html).not.toContain('type="file"');
  });

  it("GET /api returns API docs HTML", async () => {
    const res = await api("/api", { headers: { Accept: "text/html" } });
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain("API reference");
    expect(html).toContain("/api/v1/artifacts");
  });

  it("GET /skill.md returns markdown", async () => {
    const res = await api("/skill.md");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/markdown");
    const md = await res.text();
    expect(md).toMatch(/^---\nname: agentdrop/);
  });

  it("GET / serves HTML even when Accept is JSON (browser-first route)", async () => {
    const res = await api("/", { headers: { Accept: "application/json" } });
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/html");
  });

  it("GET /dashboard requires Access", async () => {
    const res = await api("/dashboard", { headers: { Accept: "text/html" } });
    expect(res.status).toBe(401);
  });
});
