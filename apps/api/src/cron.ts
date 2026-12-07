import type { AppEnv } from "./config";
import { cleanupExpired } from "./lifecycle";

export { cleanupExpired };

/** Workers cron handler (wrangler.jsonc "triggers"). The Node runtime runs the same cleanup on a timer. */
export default {
  async scheduled(_event: ScheduledEvent, env: AppEnv, _ctx: ExecutionContext) {
    await cleanupExpired(env);
  },
};
