import path from "node:path";
import { defineConfig } from "vitest/config";

/**
 * The Node runtime (Docker): the same integration suite as the Workers config,
 * run on node:sqlite and local disk. `cloudflare:test` resolves to the Node
 * shim in test/node/. Node-only unit tests live in test/node/*.test.ts.
 */
export default defineConfig({
  resolve: {
    alias: [
      {
        find: /^cloudflare:test$/,
        replacement: path.resolve(import.meta.dirname, "test/node/cloudflare-test.ts"),
      },
    ],
  },
  test: {
    globals: true,
    environment: "node",
    setupFiles: ["./test/setup.ts"],
    include: ["test/**/*.test.ts"],
    exclude: ["test/e2e/**/*.test.ts"],
    testTimeout: 30_000,
    fileParallelism: false,
  },
});
