/**
 * Runtime ports. The app depends only on these shapes, so each runtime supplies
 * its own implementation: Cloudflare bindings (D1 + R2, which satisfy these
 * types directly), Docker/Node (node:sqlite + local disk), and later GCP and AWS.
 * Keep these to the calls the app actually makes.
 */

/** A prepared statement. D1 and node:sqlite both satisfy this. */
export interface SqlStatement {
  bind(...values: unknown[]): SqlStatement;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results?: T[] }>;
  run(): Promise<unknown>;
}

/** A SQL database. `batch` runs its statements in one transaction. */
export interface SqlDatabase {
  prepare(query: string): SqlStatement;
  batch(statements: SqlStatement[]): Promise<unknown[]>;
}

export type ObjectBody = ReadableStream | ArrayBuffer | ArrayBufferView | Blob | string;

export interface PutOptions {
  httpMetadata?: { contentType?: string };
}

export interface StoredObject {
  readonly body: ReadableStream;
  readonly size: number;
  /** Quoted entity tag. */
  readonly httpEtag: string;
  readonly httpMetadata?: { contentType?: string };
}

export interface UploadedPart {
  partNumber: number;
  etag: string;
}

export interface MultipartUpload {
  uploadPart(partNumber: number, value: ObjectBody): Promise<UploadedPart>;
  complete(parts: UploadedPart[]): Promise<unknown>;
  abort(): Promise<void>;
}

/** Object bytes keyed by string. Keys are opaque: an implementation must not interpret them. */
export interface ObjectStore {
  put(key: string, value: ObjectBody, options?: PutOptions): Promise<unknown>;
  get(key: string): Promise<StoredObject | null>;
  delete(key: string): Promise<void>;
  createMultipartUpload(key: string, options?: PutOptions): Promise<{ uploadId: string }>;
  resumeMultipartUpload(key: string, uploadId: string): MultipartUpload;
}
