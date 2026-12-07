/**
 * Stand-in for the `cloudflare:test` module on the Node runtime. Vitest maps
 * that import here (vitest.node.config.mts), so the same integration suite runs
 * against node:sqlite and local disk, the Docker runtime, not miniflare.
 *
 * The bindings come from the production Node runtime (src/node/runtime.ts), so
 * the tests exercise the same adapters the Docker image ships.
 */
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import type { AppEnv } from "../../src/config";
import { createNodeRuntime } from "../../src/node/runtime";
import worker from "../../src/index";

/** Mirrors `env.test.vars` in wrangler.jsonc. Keep the two in sync. */
const TEST_VARS: Record<string, string> = {
  CORS_ORIGINS: "*",
  PUBLIC_BASE_URL: "http://localhost",
  TURNSTILE_SITE_KEY: "test-site-key",
  TOKEN_PEPPER: "test-pepper-do-not-use-in-prod",
  TURNSTILE_SECRET_KEY: "test-turnstile-secret",
  CF_ACCESS_TEAM_DOMAIN: "https://test.cloudflareaccess.com",
  CF_ACCESS_AUD: "test-aud",
  PAID_EMAILS: "paid@test.com",
};

const runtime = createNodeRuntime({
  dataDir: mkdtempSync(path.join(tmpdir(), "agentdrop-node-test-")),
  migrationsDir: path.resolve(import.meta.dirname, "../../migrations"),
  vars: TEST_VARS,
});

/** The same bindings the Worker sees: `DB` and `DATA` plus the test vars. */
export const env = runtime.env as AppEnv & { TEST_MIGRATIONS?: unknown };

function executionContext(): ExecutionContext {
  return {
    waitUntil: () => {},
    passThroughOnException: () => {},
    props: {},
  } as unknown as ExecutionContext;
}

export const SELF = {
  fetch(input: string | URL | Request, init?: RequestInit): Promise<Response> {
    const request = new Request(input, init);
    return worker.fetch(request, env, executionContext());
  },
};

/** Migrations already ran when the runtime started (production does the same on boot). */
export async function applyD1Migrations(): Promise<void> {}

export function createExecutionContext(): ExecutionContext {
  return executionContext();
}

export async function waitOnExecutionContext(_ctx: ExecutionContext): Promise<void> {}
