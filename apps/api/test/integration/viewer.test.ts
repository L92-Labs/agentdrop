import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { api, fakeAccessJwt, initDevice, uploadArtifact } from "../helpers";

describe("viewer routes", () => {
  it("serves HTML viewer and raw bytes", async () => {
    const { token } = await initDevice();
    const uploaded = await uploadArtifact(token, { filename: "view.png" });
    const id = String(uploaded.id);

    const viewer = await api(`/a/${id}`, { headers: { Accept: "text/html" } });
    expect(viewer.status).toBe(200);
    expect(viewer.headers.get("content-type")).toContain("text/html");
    const html = await viewer.text();
    expect(html).toContain("view.png");
    expect(html).toContain("agentdrop");
    // No delete control for a visitor who cannot delete.
    expect(html).not.toContain("data-artifact-id=");
    expect(html).toContain(`<a class="btn btn-primary" href="http://localhost/r/${id}/view.png" download>Download</a>`);

    const raw = await api(`/r/${id}/view.png`);
    expect(raw.status).toBe(200);
    expect(raw.headers.get("content-type")).toContain("image/png");
    expect((await raw.arrayBuffer()).byteLength).toBeGreaterThan(0);
  });

  it("offers delete on the viewer to the owning account only", async () => {
    const { token } = await initDevice();
    const { id } = await uploadArtifact(token, { filename: "owned.png" });

    // Anonymous visitor and the device that uploaded: no delete control.
    for (const headers of [{ Accept: "text/html" }, { Accept: "text/html", Authorization: `Bearer ${token}` }]) {
      const html = await (await api(`/a/${id}`, { headers })).text();
      expect(html).not.toContain("data-artifact-id=");
      expect(html).not.toContain('onclick="deleteArtifactAndGo(');
    }

    // Link the device to an account; that account sees the control.
    const start = await api("/api/v1/link/start", { method: "POST", token });
    const { link_code } = (await start.json()) as { link_code: string };
    const ownerJwt = await fakeAccessJwt("viewer-owner", "viewer-owner@test.com");
    expect((await api(`/link/${link_code}`, { method: "POST", accessJwt: ownerJwt })).status).toBe(200);

    const asOwner = await api(`/a/${id}`, { headers: { Accept: "text/html" }, accessJwt: ownerJwt });
    expect(asOwner.status).toBe(200);
    const html = await asOwner.text();
    expect(html).toContain(`data-artifact-id="${id}"`);
    expect(html).toContain("deleteArtifactAndGo(");

    // A different signed-in account does not own the file.
    const strangerJwt = await fakeAccessJwt("viewer-stranger", "viewer-stranger@test.com");
    const asStranger = await api(`/a/${id}`, { headers: { Accept: "text/html" }, accessJwt: strangerJwt });
    expect(asStranger.status).toBe(200);
    expect(await asStranger.text()).not.toContain("data-artifact-id=");
  });

  it("returns 404 for unknown artifact", async () => {
    const res = await api("/a/art_doesnotexist", { headers: { Accept: "text/html" } });
    expect(res.status).toBe(404);
  });

  it("returns 404 for expired artifact viewer and raw", async () => {
    const { token } = await initDevice();
    const uploaded = await uploadArtifact(token, { filename: "old.png" });
    const id = String(uploaded.id);
    await env.DB.prepare("UPDATE artifacts SET expires_at = ? WHERE id = ?")
      .bind(Date.now() - 1000, id)
      .run();

    expect((await api(`/a/${id}`, { headers: { Accept: "text/html" } })).status).toBe(404);
    expect((await api(`/r/${id}/old.png`)).status).toBe(404);
  });

  it("serves /a/:id/render for HTML with CSP", async () => {
    const { token } = await initDevice();
    const form = new FormData();
    form.append(
      "file",
      new File([new TextEncoder().encode("<h1>hi</h1>")], "page.html", { type: "text/html" }),
    );
    const up = await api("/api/v1/artifacts", { method: "POST", token, body: form });
    expect(up.status).toBe(200);
    const { id } = (await up.json()) as { id: string };

    const res = await api(`/a/${id}/render`);
    expect(res.status).toBe(200);
    const policy = res.headers.get("content-security-policy");
    expect(policy).toContain("sandbox allow-scripts; default-src 'none'; script-src 'unsafe-inline';");
    expect(policy).toContain("base-uri about:;");
    expect(policy).not.toContain("allow-same-origin");
    expect(res.headers.get("referrer-policy")).toBe("no-referrer");
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    const raw = await api(`/r/${id}/page.html`);
    expect(raw.headers.get("content-disposition")).toBe("attachment");
    expect(await raw.text()).toBe("<h1>hi</h1>");
    expect(await res.text()).toContain('srcdoc="&lt;h1>hi&lt;/h1>"');
  });

  it("secret HTML viewer iframe points at /render?s=… and loads", async () => {
    const { token } = await initDevice();
    const start = await api("/api/v1/link/start", { method: "POST", token });
    const { link_code } = (await start.json()) as { link_code: string };
    const jwt = await fakeAccessJwt("html-secret-owner", "html-secret@test.com");
    await api(`/link/${link_code}`, { method: "POST", accessJwt: jwt });

    const form = new FormData();
    form.append(
      "file",
      new File([new TextEncoder().encode("<p>secret-html</p>")], "secret.html", {
        type: "text/html",
      }),
    );
    form.append("visibility", "secret");
    const up = await api("/api/v1/artifacts", { method: "POST", token, body: form });
    expect(up.status).toBe(200);
    const { id, share_token, url } = (await up.json()) as {
      id: string;
      share_token: string;
      url: string;
    };

    const viewer = await api(`${new URL(url).pathname}${new URL(url).search}`, {
      headers: { Accept: "text/html" },
    });
    expect(viewer.status).toBe(200);
    const html = await viewer.text();
    expect(html).toContain(`/a/${id}/render?s=${share_token}`);
    expect(html).not.toContain(`?s=${share_token}/render`);

    const render = await api(`/a/${id}/render?s=${share_token}`);
    expect(render.status).toBe(200);
    expect(await render.text()).toContain("secret-html");
  });

  it("renders markdown with absolute image urls", async () => {
    const { token } = await initDevice();
    const md = "# Hello\n\n![x](https://example.com/a.png)\n";
    const form = new FormData();
    form.append("file", new File([new TextEncoder().encode(md)], "note.md", { type: "text/markdown" }));
    const up = await api("/api/v1/artifacts", { method: "POST", token, body: form });
    const { id } = (await up.json()) as { id: string };

    const viewer = await api(`/a/${id}`, { headers: { Accept: "text/html" } });
    expect(viewer.status).toBe(200);
    const html = await viewer.text();
    expect(html).toContain("<h1>");
    expect(html).toContain("Hello");
    expect(html).toContain('src="https://example.com/a.png"');
    expect(html).toContain("md-body");
  });

  it("gates password-protected shares until unlock", async () => {
    const { token } = await initDevice();
    const form = new FormData();
    form.append("file", new File([new TextEncoder().encode("secret-bytes")], "x.txt", { type: "text/plain" }));
    form.append("password", "hunter2");
    const up = await api("/api/v1/artifacts", { method: "POST", token, body: form });
    const { id, password_protected } = (await up.json()) as {
      id: string;
      password_protected: boolean;
    };
    expect(password_protected).toBe(true);

    // Anonymous without a cookie sees the password gate
    const gated = await api(`/a/${id}`, { headers: { Accept: "text/html" } });
    expect(gated.status).toBe(401);
    const gatedHtml = await gated.text();
    expect(gatedHtml).toContain("password-protected");

    // Owning device skips password
    const asOwner = await api(`/a/${id}`, {
      headers: { Accept: "text/html" },
      token,
    });
    expect(asOwner.status).toBe(200);

    // Wrong password
    const bad = await api(`/a/${id}/unlock`, {
      method: "POST",
      body: (() => {
        const f = new FormData();
        f.append("password", "wrong");
        return f;
      })(),
    });
    expect(bad.status).toBe(401);
    expect(await bad.text()).toContain("Wrong password.");

    // Correct unlock sets cookie and redirects
    const unlock = await api(`/a/${id}/unlock`, {
      method: "POST",
      body: (() => {
        const f = new FormData();
        f.append("password", "hunter2");
        return f;
      })(),
      redirect: "manual",
    });
    expect(unlock.status).toBe(303);
    const setCookie = unlock.headers.get("set-cookie") ?? "";
    expect(setCookie).toContain(`ad_pw_${id}=`);

    const opened = await api(`/a/${id}`, {
      headers: { Accept: "text/html", Cookie: setCookie.split(";")[0]! },
    });
    expect(opened.status).toBe(200);
    const openedHtml = await opened.text();
    expect(openedHtml).toContain("x.txt");
    expect(openedHtml).toContain('<span class="badge">TXT</span>');
    expect(openedHtml).toContain('<span class="badge">12 B</span>');
  });

  it.each([false, true])("keeps file metadata off the password gate (wrong password: %s)", async (wrongPassword) => {
    const { token } = await initDevice();
    const form = new FormData();
    form.append("file", new File([new Uint8Array(3145)], "private.pdf", { type: "application/pdf" }));
    form.append("title", "Shared document");
    form.append("password", "correct-password");
    const upload = await api("/api/v1/artifacts", { method: "POST", token, body: form });
    expect(upload.status).toBe(200);
    const { id } = (await upload.json()) as { id: string };

    const password = new FormData();
    password.append("password", "wrong-password");
    const response = wrongPassword
      ? await api(`/a/${id}/unlock`, { method: "POST", body: password })
      : await api(`/a/${id}`, { headers: { Accept: "text/html" } });
    expect(response.status).toBe(401);
    const html = await response.text();
    expect(html).toContain("<h1>Shared document</h1>");
    expect(html).toContain("This share is password-protected.");
    expect(html).toContain(`<form method="POST" action="/a/${id}/unlock">`);
    expect(html.includes("Wrong password.")).toBe(wrongPassword);
    expect(html).not.toMatch(/class="badge(?:-row)?"|\.pdf|application\/pdf|>PDF<|\b3145\b|\d+(?:\.\d+)? (?:B|KB|MB|GB)\b/);
  });

  it("shows a file object with its size for a file the browser cannot preview", async () => {
    const { token } = await initDevice();
    const form = new FormData();
    form.append("file", new File([new Uint8Array(2048)], "build.bin", { type: "application/octet-stream" }));
    const up = await api("/api/v1/artifacts", { method: "POST", token, body: form });
    expect(up.status).toBe(200);
    const { id } = (await up.json()) as { id: string };

    const html = await (await api(`/a/${id}`, { headers: { Accept: "text/html" } })).text();
    expect(html).toContain('<div class="file-glyph" aria-hidden="true">bin</div>');
    expect(html).toContain('<p class="file-name">build.bin</p>');
    expect(html).toContain('<span class="badge">2.0 KB</span>');
  });

  it("blocks private render without Access", async () => {
    const { token } = await initDevice();
    const start = await api("/api/v1/link/start", { method: "POST", token });
    const { link_code } = (await start.json()) as { link_code: string };
    const jwt = await fakeAccessJwt("render-owner", "render@test.com");
    await api(`/link/${link_code}`, { method: "POST", accessJwt: jwt });

    const form = new FormData();
    form.append(
      "file",
      new File([new TextEncoder().encode("<p>secret</p>")], "secret.html", { type: "text/html" }),
    );
    form.append("visibility", "private");
    const up = await api("/api/v1/artifacts", { method: "POST", token, body: form });
    const { id } = (await up.json()) as { id: string };

    expect((await api(`/a/${id}/render`)).status).toBe(403);
    const ok = await api(`/a/${id}/render`, { accessJwt: jwt });
    expect(ok.status).toBe(200);
  });
});
