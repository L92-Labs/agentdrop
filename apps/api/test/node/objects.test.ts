import { existsSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { diskObjectStore } from "../../src/node/objects";

async function text(stream: ReadableStream): Promise<string> {
  return new Response(stream).text();
}

describe("diskObjectStore (R2-shaped adapter)", () => {
  let root: string;

  beforeEach(() => {
    root = mkdtempSync(path.join(tmpdir(), "agentdrop-objects-"));
  });

  afterEach(() => {
    rmSync(root, { recursive: true, force: true });
  });

  it("round-trips a stream with its content type", async () => {
    const store = diskObjectStore(root);
    const body = new Blob(["hello stream"]).stream();
    await store.put("artifacts/d/a/hello.txt", body, { httpMetadata: { contentType: "text/plain" } });

    const got = await store.get("artifacts/d/a/hello.txt");
    expect(got).not.toBeNull();
    expect(got!.size).toBe(12);
    expect(got!.httpMetadata?.contentType).toBe("text/plain");
    expect(got!.httpEtag).toMatch(/^"12-\d+"$/);
    expect(await text(got!.body)).toBe("hello stream");
  });

  it("stores strings, buffers and blobs", async () => {
    const store = diskObjectStore(root);
    await store.put("s", "string body");
    await store.put("b", new Uint8Array([104, 105]).buffer);
    await store.put("v", new Blob(["blob body"]));
    expect(await text((await store.get("s"))!.body)).toBe("string body");
    expect(await text((await store.get("b"))!.body)).toBe("hi");
    expect(await text((await store.get("v"))!.body)).toBe("blob body");
    expect((await store.get("s"))!.httpMetadata).toBeUndefined();
  });

  it("returns null for a missing key and removes objects on delete", async () => {
    const store = diskObjectStore(root);
    expect(await store.get("nope")).toBeNull();
    await store.put("gone", "x", { httpMetadata: { contentType: "text/plain" } });
    await store.delete("gone");
    expect(await store.get("gone")).toBeNull();
    await store.delete("gone"); // deleting twice is fine, like R2
  });

  it("keeps keys inside the root, even when they contain path segments", async () => {
    const store = diskObjectStore(root);
    const evil = "artifacts/dev/id/../../../../escape.txt";
    await store.put(evil, "contained");
    expect(await text((await store.get(evil))!.body)).toBe("contained");
    // Everything written lives under root.
    const entries = readdirSync(path.join(root, "objects"));
    expect(entries.length).toBeGreaterThan(0);
    expect(existsSync(path.join(root, "..", "escape.txt"))).toBe(false);
  });

  it("assembles multipart parts in part-number order", async () => {
    const store = diskObjectStore(root);
    const { uploadId } = await store.createMultipartUpload("big.bin", { httpMetadata: { contentType: "application/octet-stream" } });
    const upload = store.resumeMultipartUpload("big.bin", uploadId);

    const second = await upload.uploadPart(2, new TextEncoder().encode("BBB"));
    const first = await upload.uploadPart(1, new TextEncoder().encode("AAA"));
    expect(first).toEqual({ partNumber: 1, etag: expect.stringMatching(/^[0-9a-f]{64}$/) });

    await upload.complete([second, first]);
    const got = await store.get("big.bin");
    expect(await text(got!.body)).toBe("AAABBB");
    expect(got!.httpMetadata?.contentType).toBe("application/octet-stream");
    expect(existsSync(path.join(root, "multipart", uploadId))).toBe(false);
  });

  it("abort removes staged parts", async () => {
    const store = diskObjectStore(root);
    const { uploadId } = await store.createMultipartUpload("aborted.bin");
    const upload = store.resumeMultipartUpload("aborted.bin", uploadId);
    await upload.uploadPart(1, "partial");
    await upload.abort();
    expect(existsSync(path.join(root, "multipart", uploadId))).toBe(false);
    expect(await store.get("aborted.bin")).toBeNull();
  });

  it("rejects malformed upload ids and part numbers", async () => {
    const store = diskObjectStore(root);
    expect(() => store.resumeMultipartUpload("k", "../../etc")).toThrow(/invalid upload id/);
    const { uploadId } = await store.createMultipartUpload("k");
    await expect(store.resumeMultipartUpload("k", uploadId).uploadPart(0, "x")).rejects.toThrow(/invalid part number/);
  });
});
