import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { configuredCloudStore } from "../../src/node/cloud-objects";
import { verifyIapAssertion } from "../../src/node/iap";
import { createNodeRuntime } from "../../src/node/runtime";

afterEach(() => vi.unstubAllGlobals());

describe("Cloud storage", () => {
  it("fails at startup when provider credentials are missing", () => {
    expect(() => configuredCloudStore({ OBJECT_STORE: "s3" })).toThrow("OBJECT_BUCKET");
  });

  it("uses GCS XML, signs requests, and validates multipart completion", async () => {
    const store = configuredCloudStore({
      OBJECT_STORE: "gcs", OBJECT_BUCKET: "agentdrop-test", OBJECT_ACCESS_KEY: "test-key", OBJECT_SECRET_KEY: "test-secret",
    })!;
    const fetchMock = vi.fn(async (url: string, options: RequestInit) => {
      expect(new URL(url).hostname).toBe("storage.googleapis.com");
      const header = new Headers(options.headers).get("authorization");
      expect(header).toMatch(/AWS4-HMAC-SHA256 Credential=test-key\/\d{8}\/auto\/s3\/aws4_request/);
      if (url.endsWith("uploads=")) return new Response("<InitiateMultipartUploadResult><UploadId>a+b=</UploadId></InitiateMultipartUploadResult>");
      if (options.method === "PUT") return new Response(null, { headers: { etag: "\"part\"" } });
      expect(url).toContain("uploadId=a%2Bb%3D");
      return new Response("<Error><Code>InternalError</Code></Error>");
    });
    vi.stubGlobal("fetch", fetchMock);
    const { uploadId } = await store.createMultipartUpload("a/../b");
    const upload = store.resumeMultipartUpload("a/../b", uploadId);
    const part = await upload.uploadPart(1, "bytes");
    await expect(upload.complete([part])).rejects.toThrow("could not complete");
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
});

describe("IAP", () => {
  it("verifies the signature, audience and issuer", async () => {
    const algorithm = { name: "ECDSA", namedCurve: "P-256" };
    const keys = await crypto.subtle.generateKey(algorithm, true, ["sign", "verify"]);
    const jwk = await crypto.subtle.exportKey("jwk", keys.publicKey);
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ keys: [{ ...jwk, kid: "test" }] })));
    const encode = (object: unknown) => Buffer.from(JSON.stringify(object)).toString("base64url");
    const now = Math.floor(Date.now() / 1000);
    for (const issuer of ["https://cloud.google.com/iap", "https://other.test"]) {
      const contents = encode({ alg: "ES256", kid: "test" }) + "." + encode({
        iss: issuer, aud: "backend", sub: "123", iat: now, exp: now + 300,
      });
      const signature = Buffer.from(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" },
        keys.privateKey, Buffer.from(contents))).toString("base64url");
      const jwt = contents + "." + signature;
      expect(await verifyIapAssertion(jwt, "backend")).toEqual(
        issuer.includes("google.com") ? { subject: "iap:123", email: null } : null,
      );
      expect(await verifyIapAssertion(jwt, "different-backend")).toBeNull();
      expect(await verifyIapAssertion(contents + "." + Buffer.alloc(64).toString("base64url"), "backend")).toBeNull();
    }
  });
});

describe("BigQuery audit", () => {
  it("retries failed rows without resending accepted rows", async () => {
    const dataDir = mkdtempSync(path.join(tmpdir(), "agentdrop-audit-"));
    const runtime = createNodeRuntime({
      dataDir, migrationsDir: path.resolve("migrations"),
      vars: { BIGQUERY_PROJECT: "project", BIGQUERY_DATASET: "dataset", BIGQUERY_TABLE: "audit" },
    });
    try {
      const db = runtime.env.DB;
      await db.prepare("INSERT INTO audit_outbox (artifact_id,event_type,size_bytes,visibility,event_time_ms) VALUES ('a','upload',3,'private',1000),('b','delete',2,'secret',1000)").run();
      vi.stubGlobal("fetch", vi.fn(async (url: string, options: RequestInit) => {
        if (url.startsWith("http://metadata.google.internal/")) {
          return Response.json({ access_token: "test-token" }, { headers: { "Metadata-Flavor": "Google" } });
        }
        expect(url).toContain("/projects/project/datasets/dataset/tables/audit/insertAll");
        expect(JSON.parse(String(options.body)).rows).toHaveLength(2);
        return Response.json({ insertErrors: [{ index: 1 }] });
      }));
      await expect(runtime.drainAudit!()).rejects.toThrow("queued for retry");
      expect((await db.prepare("SELECT artifact_id, attempts FROM audit_outbox").all()).results)
        .toEqual([{ artifact_id: "b", attempts: 1 }]);
    } finally {
      runtime.close();
      rmSync(dataDir, { recursive: true, force: true });
    }
  });
});
