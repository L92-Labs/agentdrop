import { pageDevices } from "../../src/lib/ui-devices";
import { loadConfig, type AppEnv } from "../../src/config";
import { DEFAULT_LIMITS } from "../../src/limits";
import { describe, expect, it } from "vitest";
import {
  esc,
  fileExtLabel,
  htmlRenderUrl,
  mimeKind,
  mimeLabel,
  page,
  pageApiDocs,
  pageDashboard,
  pageDemo,
  pageError,
  pageExpired,
  pageLanding,
  pageLinkApprove,
  pageLinkSuccess,
  pagePasswordGate,
  pageVerify,
  pageViewer,
  setupSection,
  sharedStyles,
  wantsHtml,
} from "../../src/lib/ui";

describe("ui", () => {
  it("esc escapes HTML", () => {
    expect(esc(`<script>"&"`)).toBe("&lt;script&gt;&quot;&amp;&quot;");
  });

  it("mimeKind categorizes types", () => {
    expect(mimeKind("image/png")).toBe("image");
    expect(mimeKind("application/pdf")).toBe("pdf");
    expect(mimeKind("application/octet-stream")).toBe("file");
    expect(mimeKind("video/mp4")).toBe("video");
    expect(mimeKind("audio/mpeg")).toBe("audio");
    expect(mimeKind("application/json")).toBe("text");
    expect(mimeKind("text/markdown")).toBe("markdown");
    expect(mimeKind("text/html")).toBe("html");
  });

  it("mimeLabel returns short codes", () => {
    expect(mimeLabel("image/jpeg")).toBe("img");
    expect(mimeLabel("video/mp4")).toBe("vid");
    expect(mimeLabel("audio/wav")).toBe("aud");
  });

  it("pageLanding includes setup section and base URL", () => {
    const html = pageLanding("http://localhost", DEFAULT_LIMITS);
    expect(html).toContain("Set up this machine");
    expect(html).toContain("http://localhost/skill.md");
    expect(html).not.toContain('onclick="copyText("Set up');
  });

  it("pageLanding puts skill setup in the hero, keeps the prompt collapsible and lists every pathway", () => {
    const html = pageLanding("http://localhost", DEFAULT_LIMITS);
    const hero = html.slice(html.indexOf('class="hero-split"'), html.indexOf("Three ways in"));
    expect(hero).toContain('id="setup"');
    expect(hero).toContain(">Copy skill setup</button>");
    expect(hero).toMatch(/<details class="prompt-details">\s*<summary>Show the full prompt<\/summary>\s*<pre class="prompt-text"/);
    for (const text of ["http://localhost/api/v1/artifacts", 'href="http://localhost/skill.md"', "http://localhost/mcp"])
      expect(html.slice(html.indexOf("Three ways in"))).toContain(text);
    expect(html).toMatch(/<ul class="limit-list" aria-label="Upload limits">(<li>[^<]+<\/li>){3}<\/ul>/);
    expect(html).not.toContain('class="hero-aside"');
  });

  it("adapts onboarding to enrollment and sign-in without exposing configuration values", () => {
    const config = loadConfig({ ENROLL_TOKEN: "fixture-only", VERIFY_PROXY_IDENTITY: async () => null } as unknown as AppEnv);
    const landing = pageLanding("http://localhost", DEFAULT_LIMITS, config);
    const docs = pageApiDocs("http://localhost", config);
    expect(docs).toContain("Google IAP");
    expect(docs).toContain("Full API documentation");
    for (const html of [landing, docs]) {
      expect(html).toContain("X-Enroll-Token");
      expect(html).not.toContain("fixture-only");
      expect(html).not.toContain("from R2");
    }
    expect(pageApiDocs("http://localhost", loadConfig({} as AppEnv))).toContain("linking are disabled");
  });

  it("setupSection copies the displayed prompt from a single source", () => {
    const html = setupSection("http://localhost");
    expect(html).toContain('id="setup-prompt"');
    expect(html).toContain("getElementById('setup-prompt').textContent");
  });

  it("wantsHtml detects HTML paths", () => {
    const mk = (path: string, accept?: string) => ({
      req: {
        path,
        header: (n: string) => (n.toLowerCase() === "accept" ? accept : undefined),
      },
    });
    expect(wantsHtml(mk("/", "application/json"))).toBe(true);
    expect(wantsHtml(mk("/dashboard"))).toBe(true);
    expect(wantsHtml(mk("/api/v1/device/init", "application/json"))).toBe(false);
    expect(wantsHtml(mk("/foo", "text/html"))).toBe(true);
  });

  it("pageDashboard includes delete controls", () => {
    const html = pageDashboard(
      "user@test.com",
      1,
      [
        {
          id: "art_abc",
          filename: "shot.png",
          title: "Shot",
          mime: "image/png",
          visibility: "public",
          url: "http://localhost/a/art_abc",
          raw_url: "http://localhost/r/art_abc/shot.png",
          expires_at: new Date(Date.now() + 3 * 86_400_000).toISOString(),
        },
      ],
      { used: 100, max: 1000, usedLabel: "100 B", maxLabel: "1000 B" },
      { logoutUrl: "https://team.example/cdn-cgi/access/logout?returnTo=http://localhost" },
    );
    expect(html).toContain("deleteArtifact");
    expect(html).toContain('data-artifact-id="art_abc"');
    expect(html).toContain("btn-danger");
    expect(html).toContain("user@test.com");
    expect(html).not.toContain("data-device-id");
    expect(html).not.toContain('id="devices"');
    expect(html).toContain('href="/dashboard/devices"');
    expect(html).toContain("100 B");
    expect(html).toContain("Log out");
    expect(html).toContain("Expires in");
    expect(html).toContain("setExpiry");
    expect(html).toContain("Shorten expiry to");
    expect(html).toContain("targetName(btn)");
    expect(pageDashboard("u@test.com", 0, [], { used: 3, max: 2, usedLabel: "3 B", maxLabel: "2 B" })).toContain("Over quota");
    expect(html).toContain(">Expire in 7 days</button>");
    expect(html).toContain(">Expire now</button>");
    expect(html.split("</header>")[0]).toContain('<a class="btn btn-ghost topbar-logout"');
    expect(pageDashboard("member@test.com", 0, [])).not.toContain('aria-label="Log out"');
  });

  it("pageDevices lists revoke controls, escapes labels and keeps focus fallbacks", () => {
    const html = pageDevices("user@test.com", [{ id: "dvc_1", label: "<b>box</b>" }, { id: "dvc_2", label: null }], { maxFileLabel: "1 MB" });
    expect(html).toContain("<h1>Devices</h1>");
    expect(html).toContain('aria-current="page">Devices</a>');
    expect(html).toContain('data-device-id="dvc_1"');
    expect(html).toContain("revokeDevice");
    expect(html).toContain('id="devices-heading"');
    expect(html).not.toContain("<b>box</b>");
    expect(pageDevices("u@test.com", [])).toContain("No linked devices yet.");
    expect(pageDevices("u@test.com", [{ id: "d", label: "Box" }], { lang: "zh-TW" })).toContain("撤銷 Box");
  });

  it("pageViewer shows delete only when the viewer can delete", () => {
    const opts = {
      id: "art_xyz",
      title: "t",
      filename: "f.png",
      mime: "image/png",
      viewUrl: "http://localhost/a/art_xyz",
      rawUrl: "http://localhost/r/art_xyz/f.png",
      visibility: "public",
      expiresAt: new Date().toISOString(),
    };
    const anonymous = pageViewer(opts);
    expect(anonymous).not.toContain("data-artifact-id=");
    expect(anonymous).not.toContain('onclick="deleteArtifactAndGo(');
    expect(anonymous).not.toContain('class="btn btn-danger"');

    const owner = pageViewer({ ...opts, canDelete: true });
    expect(owner).toContain('data-artifact-id="art_xyz"');
    expect(owner).toContain("onclick=\"deleteArtifactAndGo(this.dataset.artifactId, this, '/dashboard')\"");
  });

  const artifact = (over: Record<string, unknown> = {}) => ({
    id: "art_abc",
    filename: "shot.png",
    title: "Shot",
    mime: "image/png",
    visibility: "public",
    url: "http://localhost/a/art_abc",
    raw_url: "http://localhost/r/art_abc/shot.png",
    expires_at: new Date(Date.now() + 3 * 86_400_000).toISOString(),
    ...over,
  });
  const viewer = (mime: string, extra: Record<string, unknown> = {}) =>
    pageViewer({
      id: "art_v",
      title: "t",
      filename: "f",
      mime,
      viewUrl: "http://localhost/a/art_v",
      rawUrl: "http://localhost/r/art_v/f",
      visibility: "public",
      expiresAt: new Date().toISOString(),
      ...extra,
    });

  it("viewer offers one download control, primary and first in the action row", () => {
    const kinds = [
      "image/png",
      "video/mp4",
      "audio/mpeg",
      "application/pdf",
      "text/html",
      "text/markdown",
      "text/plain",
      "application/json",
      "application/octet-stream",
    ];
    for (const mime of kinds) {
      const html = viewer(mime);
      const row = html.slice(html.indexOf('<div class="viewer-actions">'), html.indexOf('<div class="viewer-stage'));
      expect(html.match(/>Download<\/a>/g) ?? [], mime).toHaveLength(1);
      expect(row, mime).toMatch(
        /^<div class="viewer-actions">\s*<a class="btn btn-primary" href="http:\/\/localhost\/r\/art_v\/f" download>Download<\/a>/,
      );
    }
  });

  it("fileExtLabel takes a short final extension, else the generic label", () => {
    expect(fileExtLabel("sample-build.bin")).toBe("bin");
    expect(fileExtLabel("build.tar.gz")).toBe("gz");
    expect(fileExtLabel("Photo.JPG")).toBe("JPG");
    expect(fileExtLabel("README")).toBe("file");
    expect(fileExtLabel("archive.toolongext")).toBe("file");
  });

  it("viewer lists the file size when it is known", () => {
    expect(viewer("image/png", { sizeBytes: 41_137 })).toContain('<span class="badge">40.2 KB</span>');
    expect(viewer("image/png")).not.toContain("KB</span>");
  });

  it("viewer shows a file object for a kind the browser cannot preview", () => {
    const html = viewer("application/octet-stream", { filename: "sample-build.bin" });
    expect(html).toContain('<div class="stage-file-object">');
    expect(html).toContain('<div class="file-glyph" aria-hidden="true">bin</div>');
    expect(html).toContain('<p class="file-name">sample-build.bin</p>');
    expect(html).not.toContain('class="stage-empty"');
    // Kinds with a preview do not repeat the file name in the stage.
    expect(viewer("image/png", { filename: "shot.png" })).not.toContain('class="file-name"');
  });

  it("password gate renders the share title and unlock form without file badges", () => {
    const html = pagePasswordGate({ id: "art_x", title: "Shared document" });
    expect(html).toContain("<h1>Shared document</h1>");
    expect(pagePasswordGate({ id: "art_x", title: "t", error: "Wrong password" })).toContain('aria-invalid="true" aria-describedby="password-error"');
    expect(viewer("image/png")).toContain('aria-controls="file-title"');
    expect(pageLinkSuccess()).toContain("<h1>Device linked</h1>");
    expect(html).toContain('<form method="POST" action="/a/art_x/unlock">');
    expect(html).not.toContain('class="badge-row"');
  });

  it("keeps viewer actions sticky and scrolls long commands inside their terminal", () => {
    const css = sharedStyles();
    expect(css).toMatch(/\.viewer-toolbar \{\s*position: sticky;/);
    expect(css).toContain(".terminal pre.code { overflow-x: visible; width: max-content; min-width: 100%; }");
  });

  it("dashboard card keeps secondary actions in a hidden manage panel", () => {
    const html = pageDashboard("u@test.com", 0, [artifact()]);
    expect(html).toContain(
      'aria-expanded="false" aria-controls="manage-art_abc" onclick="toggleManage(this)"',
    );
    expect(html).toContain('<div class="manage-panel" id="manage-art_abc" hidden>');
    expect(html).toContain("function toggleManage(btn)");
    expect(html).toContain("getElementById(btn.getAttribute('aria-controls'))");
    expect(html).not.toContain('<div class="manage-group" data-share-group>');
  });

  it("dashboard share group only renders for secret artifacts", () => {
    const html = pageDashboard("u@test.com", 0, [artifact({ id: "art_s", visibility: "secret" })]);
    expect(html).toContain('<div class="manage-group" data-share-group>');
    expect(html).toContain('data-share-action="rotate"');
    expect(html).toContain('data-share-action="revoke"');
  });

  it("uses local previews and does not request password-protected images", () => {
    const html = pageDashboard("member@example.test", 0, [
      artifact({ password_protected: true }),
      ...["text/html", "application/pdf", "text/markdown", "audio/mpeg", "video/mp4"].map(
        (mime, i) => artifact({ id: "art_" + i, mime, password_protected: mime === "text/html" }),
      ),
    ]);
    expect(html).not.toContain('<img src=');
    expect(html).not.toContain('href="/dashboard/settings"');
    expect(html).toContain('class="t-web"');
    expect(html).toContain('class="t-doc pdf"');
    expect(html).toContain('class="t-doc markdown"');
    expect(html.match(/class="av"/g)).toHaveLength(2);
  });

  it("mounts unlocked HTML only in view, independent of image budget", () => {
    const page = { mime: "text/html", filename: "page.html", sizeBytes: 1_200_000 };
    const html = pageDashboard("member@example.test", 0, [
      artifact({ ...page, password_protected: true, url: "/locked" }),
      artifact({ ...page, url: "/a/one?s=secret", visibility: "secret" }),
      artifact({ sizeBytes: 1_500_000 }),
      artifact({ ...page, url: "/a/two", sizeBytes: 5_000_000 }),
      artifact({ sizeBytes: 1_500_000, raw_url: "/last.png" }),
    ]);
    expect(html).not.toContain("/locked/render");
    expect(html).toContain('src="/a/one/render?s=secret" sandbox="allow-scripts"');
    expect(html).toContain('tabindex="-1" inert');
    expect(html).toContain('<template data-html-preview><iframe src="/a/two/render"');
    expect(html).toContain('<img src="/last.png"');
    expect(html).toContain("new IntersectionObserver");
    expect(html).toContain("if (!isIntersecting) frame?.remove()");
    expect(html).not.toContain("Load preview");
  });

  it("bounds preview bytes and skips locked, oversized and unknown-size images", () => {
    const files = [1_500_001, undefined, 1_400_000, 1_500_000, 100_001, 100_000, 1].map((sizeBytes, i) =>
      artifact({ id: "art_" + i, sizeBytes, raw_url: "/preview/" + i }));
    const html = pageDashboard("member@example.test", 0, [
      artifact({ password_protected: true, sizeBytes: 50 }), ...files,
    ]);
    expect(Array.from(html.matchAll(/<img src="([^"]+)"/g), match => match[1])).toEqual([
      "/preview/2", "/preview/3", "/preview/5",
    ]);
    expect(html.match(/class="t-photo"/g)).toHaveLength(5);
  });

  it("each artifact card has exactly one primary link: open", () => {
    const html = pageDashboard("u@test.com", 0, [artifact(), artifact({ id: "art_2", visibility: "secret" })]);
    const cards = html.split('<article class="artifact-card"').slice(1);
    expect(cards).toHaveLength(2);
    expect(html).toContain('aria-labelledby="title-art_abc"');
    expect(html).toContain('aria-label="Copy link for ');
    expect(html).toContain('class="skip" href="#main"');
    expect(html).not.toContain("alert(");
    for (const card of cards) {
      const primaries = card.match(/<a class="btn btn-primary"[^>]*>[^<]*<\/a>/g) ?? [];
      expect(primaries).toHaveLength(1);
      expect(primaries[0]).toContain(">Open</a>");
    }
  });

  it("topbar renders brand, nav, then logout; no logout when absent", () => {
    const withLogout = page({ title: "x", body: "", logoutUrl: "https://team.example/logout" });
    const brand = withLogout.indexOf('<a class="brand"');
    const nav = withLogout.indexOf('<nav class="nav"');
    const logout = withLogout.indexOf('<a class="btn btn-ghost topbar-logout"');
    expect(brand).toBeGreaterThan(-1);
    expect(nav).toBeGreaterThan(brand);
    expect(logout).toBeGreaterThan(nav);

    const without = page({ title: "x", body: "" });
    expect(without).toContain('<div class="wrap bar">');
    expect(without).not.toContain("Log out");
  });

  it("setup has one prompt and both scroll regions are focusable", () => {
    const html = pageLanding("http://localhost", DEFAULT_LIMITS);
    expect(html.match(/id="setup-prompt"/g)).toHaveLength(1);
    expect(html).toContain('class="prompt-text" id="setup-prompt" tabindex="0" role="region" aria-label="Setup prompt"');
    expect(html).toContain('class="terminal" tabindex="0" role="region" aria-label="Example upload command"');
  });

  it("verify page wraps the widget in a focusable region and sizes #turnstile", () => {
    const html = pageVerify("site", "/verify/dvc_1");
    expect(html).toContain(
      'class="turnstile-wrap" id="turnstile-wrap" tabindex="0" role="region" aria-label="Verification challenge"',
    );
    expect(html).toContain("document.getElementById('turnstile').setAttribute('data-size'");
    expect(html).toContain("w.removeAttribute('tabindex')");
  });

  it("every page and preview uses the workspace header and fonts without inline style attributes", () => {
    const pages = [
      pageDemo(),
      pageLanding("http://localhost", DEFAULT_LIMITS),
      pageDashboard("u@test.com", 2, [
        artifact(),
        artifact({ id: "art_s", visibility: "secret", mime: "text/html", password_protected: true }),
      ], { used: 1, max: 2, usedLabel: "1 B", maxLabel: "2 B" }, { logoutUrl: "/logout" }),
      pageDashboard("u@test.com", 0, []),
      pageDevices("u@test.com", [{ id: "dvc_1", label: "box" }], { logoutUrl: "/logout" }),
      pagePasswordGate({ id: "art_x", title: "t", error: "nope", mime: "text/plain", sizeBytes: 12 }),
      pageLinkApprove("CODE-1234", "u@test.com"),
      pageLinkSuccess(),
      pageExpired("gone"),
      pageVerify("site", "/verify/dvc_1"),
      pageApiDocs("http://localhost"),
      pageError("Not found", "missing", 404),
      viewer("image/png"),
      viewer("video/mp4"),
      viewer("audio/mpeg"),
      viewer("application/pdf"),
      viewer("text/html"),
      viewer("text/markdown", { markdownHtml: "<p>hi</p>" }),
      viewer("text/markdown"),
      viewer("application/json"),
      viewer("application/octet-stream"),
      viewer("application/octet-stream", { filename: "b.bin", sizeBytes: 41_137 }),
    ];
    for (const html of pages) {
      expect(html).not.toMatch(/\sstyle\s*=/i);
      expect(html).toContain('<a class="brand" href="/"><svg');
      expect(html).toContain('href="/assets/workspace-fonts-v1.css"');
      expect(html).toContain('background:var(--paper)');
      expect(html).not.toContain("fonts.googleapis.com");
    }
  });

  it("markdown viewer stage gets the doc surface only when rendered", () => {
    expect(viewer("text/markdown", { markdownHtml: "<p>hi</p>" })).toContain(
      'class="viewer-stage viewer-stage-doc"',
    );
    expect(viewer("text/markdown")).toContain('<div class="viewer-stage">');
  });

  it("htmlRenderUrl inserts /render before query string", () => {
    expect(htmlRenderUrl("http://localhost/a/art_xyz")).toBe("http://localhost/a/art_xyz/render");
    expect(htmlRenderUrl("http://localhost/a/art_xyz?s=sec_abc")).toBe(
      "http://localhost/a/art_xyz/render?s=sec_abc",
    );
  });

  it("pageViewer HTML iframe keeps secret token on /render", () => {
    const html = pageViewer({
      id: "art_html",
      title: "page",
      filename: "page.html",
      mime: "text/html",
      viewUrl: "http://localhost/a/art_html?s=sec_abc",
      rawUrl: "http://localhost/r/art_html/page.html?s=sec_abc",
      visibility: "secret",
      expiresAt: new Date().toISOString(),
    });
    expect(html).toContain('iframe src="http://localhost/a/art_html/render?s=sec_abc"');
    expect(html).toContain('sandbox="allow-scripts" referrerpolicy="no-referrer"');
    expect(html).not.toContain("?s=sec_abc/render");
  });

  it("shares compact footer links across public and workspace pages", () => {
    for (const [lang, label] of [["en", "Skill"], ["fr", "Compétence"], ["zh-TW", "技能"]] as const) {
      const home = pageLanding("http://localhost", DEFAULT_LIMITS, undefined, undefined, lang);
      const devices = pageDevices("user@example.test", [], { lang });
      const footer = home.slice(home.indexOf("<footer"), home.indexOf("</footer>"));
      expect(devices).toContain(footer);
      expect(footer).toContain("<b>Agentdrop</b>");
      expect(footer).toContain('href="/api">API</a>');
      expect(footer).toContain(`href="/skill.md">${label}</a>`);
      expect(footer).toContain('href="https://github.com/L92-Labs/agentdrop" rel="noopener">GitHub</a>');
      expect(home).toContain('popovertarget="expiry-note"');
      expect(home).toContain('id="expiry-note" popover');
    }
  });
});
