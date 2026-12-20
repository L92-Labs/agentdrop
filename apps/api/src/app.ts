import { languageFor } from "./lib/i18n";
import { Hono } from "hono";
import { cors } from "hono/cors";
import type { AppEnv } from "./config";
import { resolveCorsOrigin } from "./config";
import { errorHandler } from "./errors";
import { logger } from "./logger";
import { signedInMenu } from "./lib/workspace";
import { workspaceFonts } from "./lib/workspace-fonts";
import { skillMarkdown } from "./lib/skill";
import { pageApiDocs, pageDemo, pageError, pageLanding, wantsHtml } from "./lib/ui";
import {
  accessLogMiddleware,
  accessMiddleware,
  configMiddleware,
  deviceMiddleware,
  requestIdMiddleware,
  type AppContext,
} from "./middleware";
import { accountRoutes } from "./routes/account";
import { artifactRoutes } from "./routes/artifacts";
import { deviceRoutes } from "./routes/device";
import { health } from "./routes/health";
import { linkRoutes } from "./routes/link";
import { mcpRoutes } from "./routes/mcp";
import { multipartRoutes } from "./routes/multipart";
import { settingsRoutes } from "./routes/settings";
import { verifyRoutes } from "./routes/verify";
import { viewerRoutes } from "./routes/viewer";

export const app = new Hono<AppContext>();

app.onError(errorHandler);

app.notFound((c) => {
  logger.info(c, "not_found", { method: c.req.method, path: c.req.path });
  if (wantsHtml(c)) {
    return c.html(pageError("Not found", "The page you're looking for doesn't exist.", 404, false, languageFor(c)), 404);
  }
  return c.json({ ok: false, error: { code: "not_found", message: "not found" } }, 404);
});

app.use("*", async (c, next) => {
  await next();
  if (!c.res.headers.get("Content-Type")?.startsWith("text/html") || c.req.path.startsWith("/r/") || c.req.path.endsWith("/render")) return;
  const lang = languageFor(c);
  c.header("Content-Language", lang);
  c.header("Vary", "Accept-Language, Cookie", { append: true });
  if (c.req.method === "GET" && c.req.query("lang") === lang) {
    c.header("Cache-Control", "private, no-store");
    c.header("Set-Cookie", `agentdrop_lang=${lang}; Path=/; Max-Age=31536000; SameSite=Lax; HttpOnly` +
      (c.req.url.startsWith("https:") ? "; Secure" : ""), { append: true });
  }
});

app.use("*", configMiddleware());
app.use("*", requestIdMiddleware());
app.use("*", accessLogMiddleware());
app.use("*", accessMiddleware());
app.use("*", deviceMiddleware());

app.use(
  "*",
  cors({
    origin: (origin, c) => resolveCorsOrigin(c.get("config").corsOrigins, origin),
    allowMethods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowHeaders: ["Authorization", "Content-Type"],
  }),
);

app.get("/assets/workspace-fonts-v1.css", (c) => c.body(workspaceFonts, 200, {
  "Content-Type": "text/css; charset=utf-8",
  "Cache-Control": "private, max-age=604800",
}));

app.route("/", health);
app.route("/", deviceRoutes);
app.route("/", artifactRoutes);
app.route("/", multipartRoutes);
app.route("/", viewerRoutes);
app.route("/", linkRoutes);
app.route("/", verifyRoutes);
app.route("/", accountRoutes);
app.route("/", settingsRoutes);
app.route("/", mcpRoutes);

app.get("/skill.md", (c) => {
  const md = skillMarkdown(c.get("config"));
  return c.body(md, 200, {
    "Content-Type": "text/markdown; charset=utf-8",
    "Cache-Control": "public, max-age=3600",
  });
});

app.get("/", async (c) => {
  const config = c.get("config");
  const lang = languageFor(c);
  return c.html(pageLanding(config.publicBaseUrl, config.limits, config, await signedInMenu(c), lang));
});

app.get("/api", async (c) => {
  const config = c.get("config");
  return c.html(pageApiDocs(config.publicBaseUrl, config, await signedInMenu(c), languageFor(c)));
});

app.get("/demo", async (c) => c.html(pageDemo(await signedInMenu(c), languageFor(c))));

export type { AppEnv };
