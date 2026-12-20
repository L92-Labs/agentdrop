import { describe, expect, it } from "vitest";
import { api, fakeAccessJwt } from "../helpers";
import { pageDashboard, pageExpired, pageLinkApprove, pageLinkSuccess, pagePasswordGate, pageVerify, pageViewer } from "../../src/lib/ui";
import { pageDevices } from "../../src/lib/ui-devices";
import { language } from "../../src/lib/landing";

describe("interface language", () => {
  it("negotiates supported languages and persists explicit choices on HTML only", async () => {
    expect(language("de-DE,fr-CA;q=0.8,zh-TW;q=0.9")).toBe("zh-TW");
    expect(language("fr;q=0,en-US")).toBe("en");
    const response = await api("/api?lang=fr", { headers: { "Accept-Language": "zh-TW" } });
    expect(response.headers.get("Content-Language")).toBe("fr");
    expect(response.headers.get("Vary")).toContain("Cookie");
    expect(response.headers.get("Cache-Control")).toContain("no-store");
    const cookie = response.headers.get("Set-Cookie")?.split(";")[0];
    expect(cookie).toBe("agentdrop_lang=fr");
    const headers = { Cookie: "other=1; " + cookie, "Accept-Language": "en", Accept: "text/html" };
    expect(await response.text()).toContain("Référence de l’API");
    for (const [path, expected] of [
      ["/", "L’IA envoie."], ["/demo", "Simuler l’expiration"], ["/dashboard", "Connexion requise"],
      ["/a/art_missing", "Ce fichier n’existe pas"], ["/missing", "Introuvable"],
      ["/?lang=zh-TW", "你來驗收。"], ["/?lang=en", "Drop a file."],
    ]) expect(await (await api(path, { headers })).text()).toContain(expected);
    const skill = await api("/skill.md?lang=fr");
    expect(skill.headers.get("Set-Cookie")).toBeNull();
    expect(await skill.text()).toContain("list_tags");
  });

  it("localizes authenticated views, accessibility labels and inline validation", async () => {
    const accessJwt = await fakeAccessJwt();
    const headers = { Cookie: "agentdrop_lang=zh-TW" };
    for (const [url, text] of [
      ["/dashboard/devices", "尚未連結任何裝置"], ["/dashboard", "已連結的裝置"], ["/dashboard/settings", "標籤與生命週期"],
      ["/dashboard/settings?tab=users", "編輯配額： test@example.com"],
    ]) {
      const html = await (await api(url, { accessJwt, headers })).text();
      expect(html).toContain('<html lang="zh-TW">');
      expect(html).toContain('aria-label="語言"');
      expect(html).toContain(text);
      expect(html).toContain("登出");
    }
    const res = await api("/dashboard/settings", {
      accessJwt, method: "POST", headers: { ...headers, Origin: "http://localhost", Accept: "application/json" },
      body: new URLSearchParams({ maxFileBytes: "-1" }),
    });
    expect(await res.json()).toMatchObject({ field: "maxFileBytes", message: "無效的設定值：檔案大小" });
  });

  it("keeps file contents, device labels, tag values and commands intact", () => {
    const lang = "fr";
    const artifact = { id:"art_one", title:"Delete", filename:"Open.md", mime:"text/markdown",
      visibility:"secret", url:"/a/art_one", raw_url:"/r/art_one/Open.md", tags:["project=Home"],
      expires_at:new Date(Date.now() + 25 * 3600000).toISOString() };
    const viewer = pageViewer({ ...artifact, lang, markdownHtml:"<p>Show full title</p>",
      rawUrl:artifact.raw_url, viewUrl:artifact.url, expiresAt:artifact.expires_at });
    expect(viewer).toContain("<p>Show full title</p>");
    expect(viewer).toContain('id="file-title">Delete</h1>');
    expect(viewer).toContain("Télécharger");
    const dashboard = pageDashboard("a@example.org", 1, [artifact], undefined, { lang });
    for (const text of ["project=Home", "Open.md", "Renouveler le lien", "Expire dans 1 jour", "Nouveau lien copié"])
      expect(dashboard).toContain(text);
    expect(pageDevices("a@example.org", [{ id:"d", label:"Open" }], { lang })).toContain("Révoquer Open");
    expect(pagePasswordGate({ id:"a", title:"Test", error:"Wrong password.", lang })).toContain("Mot de passe incorrect.");
    expect(pageLinkApprove("CODE", "a@example.org", "Open", lang)).toContain("Associer cet appareil");
    expect(pageLinkSuccess(lang)).toContain("Appareil associé");
    expect(pageExpired("Expired", lang)).toContain("Lien expiré");
    expect(pageVerify("site", "/verify/id", lang)).toContain("Vérifier l’appareil");
  });
});
