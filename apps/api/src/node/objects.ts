import { createHash, randomBytes } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { ReadableStream as NodeWebReadableStream } from "node:stream/web";
import type { MultipartUpload, ObjectBody, ObjectStore, UploadedPart } from "../ports";

interface ObjectMeta {
  contentType?: string;
}

const UPLOAD_ID = /^[0-9a-f]{32}$/;

const sha256 = (data: string | Buffer) => createHash("sha256").update(data).digest("hex");

function isNotFound(error: unknown): boolean {
  return (error as NodeJS.ErrnoException | undefined)?.code === "ENOENT";
}

async function readBytes(value: ObjectBody): Promise<Buffer> {
  if (typeof value === "string") return Buffer.from(value);
  if (value instanceof ArrayBuffer) return Buffer.from(value);
  if (value instanceof Blob) return Buffer.from(await value.arrayBuffer());
  if (value instanceof ReadableStream) return Buffer.from(await new Response(value).arrayBuffer());
  return Buffer.from(value.buffer, value.byteOffset, value.byteLength);
}

async function* concatFiles(files: string[]): AsyncGenerator<Buffer> {
  for (const file of files) yield* createReadStream(file);
}

async function readMeta(file: string): Promise<ObjectMeta | null> {
  try {
    return JSON.parse(await readFile(file, "utf8")) as ObjectMeta;
  } catch (error) {
    if (isNotFound(error)) return null;
    throw error;
  }
}

/**
 * ObjectStore on local disk. Object files are named by the SHA-256 of their
 * key, so user-supplied filenames (which can hold "..") never become paths.
 * Writes go to a temp file and are renamed into place. Parts for a multipart
 * upload wait in their own directory until complete() or abort().
 */
export function diskObjectStore(root: string): ObjectStore {
  const objectsDir = path.join(root, "objects");
  const multipartDir = path.join(root, "multipart");

  const objectFile = (key: string) => path.join(objectsDir, sha256(key));
  const uploadDir = (uploadId: string) => {
    if (!UPLOAD_ID.test(uploadId)) throw new Error("invalid upload id");
    return path.join(multipartDir, uploadId);
  };

  async function commit(target: string, contentType: string | undefined, write: (tmp: string) => Promise<void>) {
    await mkdir(path.dirname(target), { recursive: true });
    const tmp = `${target}.${randomBytes(8).toString("hex")}.tmp`;
    await write(tmp);
    await rename(tmp, target);
    await writeFile(`${target}.json`, JSON.stringify({ contentType } satisfies ObjectMeta));
  }

  return {
    async put(key, value, options) {
      const contentType = options?.httpMetadata?.contentType;
      await commit(objectFile(key), contentType, async (tmp) => {
        if (value instanceof ReadableStream) {
          await pipeline(Readable.fromWeb(value as unknown as NodeWebReadableStream), createWriteStream(tmp));
        } else {
          await writeFile(tmp, await readBytes(value));
        }
      });
    },

    async get(key) {
      const file = objectFile(key);
      let info;
      try {
        info = await stat(file);
      } catch (error) {
        if (isNotFound(error)) return null;
        throw error;
      }
      const meta = await readMeta(`${file}.json`);
      return {
        body: Readable.toWeb(createReadStream(file)) as unknown as ReadableStream,
        size: info.size,
        httpEtag: `"${info.size}-${Math.trunc(info.mtimeMs)}"`,
        httpMetadata: meta?.contentType ? { contentType: meta.contentType } : undefined,
      };
    },

    async delete(key) {
      const file = objectFile(key);
      await rm(file, { force: true });
      await rm(`${file}.json`, { force: true });
    },

    async createMultipartUpload(_key, options) {
      const uploadId = randomBytes(16).toString("hex");
      const dir = uploadDir(uploadId);
      await mkdir(dir, { recursive: true });
      const meta: ObjectMeta = { contentType: options?.httpMetadata?.contentType };
      await writeFile(path.join(dir, "meta.json"), JSON.stringify(meta));
      return { uploadId };
    },

    resumeMultipartUpload(key, uploadId): MultipartUpload {
      const dir = uploadDir(uploadId);
      return {
        async uploadPart(partNumber, value): Promise<UploadedPart> {
          if (!Number.isInteger(partNumber) || partNumber < 1) throw new Error("invalid part number");
          const bytes = await readBytes(value);
          await writeFile(path.join(dir, String(partNumber)), bytes);
          return { partNumber, etag: sha256(bytes) };
        },

        async complete(parts) {
          const ordered = [...parts].sort((a, b) => a.partNumber - b.partNumber);
          const files = ordered.map((p) => path.join(dir, String(p.partNumber)));
          const meta = await readMeta(path.join(dir, "meta.json"));
          await commit(objectFile(key), meta?.contentType, (tmp) =>
            pipeline(Readable.from(concatFiles(files)), createWriteStream(tmp)),
          );
          await rm(dir, { recursive: true, force: true });
        },

        async abort() {
          await rm(dir, { recursive: true, force: true });
        },
      };
    },
  };
}
