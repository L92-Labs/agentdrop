import type { AppEnv } from "./config";
import { app } from "./app";
import cron from "./cron";

/** Cloudflare Workers entry. The Node runtime (src/node) mounts the same `app`. */
export default {
  fetch: (request: Request, env: AppEnv, ctx: ExecutionContext) => app.fetch(request, env, ctx),
  scheduled: cron.scheduled,
};

export type { AppEnv };
