// Bundles the Node runtime into dist/server.mjs and copies the migrations next
// to it. The output is self-contained apart from node:sqlite, a Node built-in.
import { build } from "esbuild";
import { cpSync, rmSync } from "node:fs";

rmSync("dist", { recursive: true, force: true });

await build({
  entryPoints: ["src/node/server.ts"],
  outfile: "dist/server.mjs",
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node22",
  logLevel: "info",
});

cpSync("migrations", "dist/migrations", { recursive: true });
