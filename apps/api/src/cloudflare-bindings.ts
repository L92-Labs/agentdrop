/**
 * Compile-time proof that Cloudflare's bindings satisfy the runtime ports, so
 * the Workers entry needs no wrapper. If a workers-types upgrade breaks this,
 * `pnpm typecheck` fails here.
 */
import type { ObjectStore, SqlDatabase } from "./ports";

type Assert<T extends true> = T;

export type D1IsSqlDatabase = Assert<D1Database extends SqlDatabase ? true : false>;
export type R2IsObjectStore = Assert<R2Bucket extends ObjectStore ? true : false>;
