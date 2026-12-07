import { createHash, createHmac } from "node:crypto";
import type { ObjectBody, ObjectStore, PutOptions, UploadedPart } from "../ports";

interface StorageOptions {
  endpoint: URL;
  bucket: string;
  region: string;
  accessKey: string;
  secretKey: string;
  sessionToken?: string;
}

const sha256 = (value: string | Uint8Array) => createHash("sha256").update(value).digest("hex");
const sign = (key: string | Uint8Array, value: string) => createHmac("sha256", key).update(value).digest();
const escapeUri = (value: string) => encodeURIComponent(value).replace(/[!'()*]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase());
const escapeXml = (value: string) => value.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]!);

async function bytes(value: ObjectBody): Promise<ArrayBuffer> {
  return new Response(value as BodyInit).arrayBuffer();
}

function uploadID(xml: string): string {
  const id = /<UploadId>([^<]+)<\/UploadId>/.exec(xml)?.[1];
  if (!id) throw new Error("Object storage response missing upload ID");
  return id.replace(/&(amp|lt|gt|quot|apos);/g, (_, name: string) =>
    ({ amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" })[name]!);
}

export function cloudObjectStore(config: StorageOptions): ObjectStore {
  async function request(
    method: string,
    key: string,
    params: Record<string, string> = {},
    body?: ArrayBuffer,
    contentType?: string,
    allowMissing = false,
  ): Promise<Response> {
    // Encode the whole opaque key so user filenames cannot alter the URL path.
    const path = "/" + escapeUri(config.bucket) + "/artifacts/" + Buffer.from(key).toString("base64url");
    const query = Object.entries(params).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)
      .map(([name, value]) => escapeUri(name) + "=" + escapeUri(value)).join("&");
    const timestamp = new Date().toISOString().replace(/[:-]|\.\d{3}/g, "");
    const date = timestamp.slice(0, 8);
    const digest = sha256(body ? new Uint8Array(body) : "");
    const headers = new Headers({
      host: config.endpoint.host,
      "x-amz-date": timestamp,
      "x-amz-content-sha256": digest,
    });
    if (contentType) headers.set("content-type", contentType);
    if (config.sessionToken) headers.set("x-amz-security-token", config.sessionToken);
    const names = [...headers.keys()].sort();
    const canonicalHeaders = names.map((name) => name + ":" + headers.get(name)!.trim().replace(/\s+/g, " ") + "\n").join("");
    const signedHeaders = names.join(";");
    const scope = date + "/" + config.region + "/s3/aws4_request";
    const canonical = [method, path, query, canonicalHeaders, signedHeaders, digest].join("\n");
    const signingKey = sign(sign(sign(sign("AWS4" + config.secretKey, date), config.region), "s3"), "aws4_request");
    const signature = sign(signingKey, ["AWS4-HMAC-SHA256", timestamp, scope, sha256(canonical)].join("\n")).toString("hex");
    headers.set("authorization", "AWS4-HMAC-SHA256 Credential=" + config.accessKey + "/" + scope +
      ", SignedHeaders=" + signedHeaders + ", Signature=" + signature);
    const res = await fetch(config.endpoint.origin + path + (query ? "?" + query : ""), {
      method, headers, body, redirect: "error", signal: AbortSignal.timeout(120_000),
    });
    if (!res.ok && !(allowMissing && res.status === 404)) {
      await res.body?.cancel();
      throw new Error("Object storage " + method + " returned " + res.status);
    }
    return res;
  }

  function resumeMultipartUpload(key: string, id: string) {
    return {
      async uploadPart(partNumber: number, value: ObjectBody): Promise<UploadedPart> {
        const response = await request("PUT", key, { partNumber: String(partNumber), uploadId: id }, await bytes(value));
        const etag = response.headers.get("etag");
        await response.body?.cancel();
        if (!etag) throw new Error("Object storage response missing part ETag");
        return { partNumber, etag };
      },
      async complete(parts: UploadedPart[]) {
        const sorted = [...parts].sort((a, b) => a.partNumber - b.partNumber);
        const xml = "<CompleteMultipartUpload>" + sorted.map(({ partNumber, etag }) =>
          "<Part><PartNumber>" + partNumber + "</PartNumber><ETag>" + escapeXml(etag) + "</ETag></Part>").join("") +
          "</CompleteMultipartUpload>";
        const response = await request("POST", key, { uploadId: id }, await bytes(xml), "application/xml");
        if (!/<CompleteMultipartUploadResult(?:\s|>)/.test(await response.text())) {
          throw new Error("Object storage could not complete multipart upload");
        }
      },
      async abort() {
        await (await request("DELETE", key, { uploadId: id }, undefined, undefined, true)).body?.cancel();
      },
    };
  }

  return {
    async put(key: string, value: ObjectBody, options?: PutOptions) {
      await (await request("PUT", key, {}, await bytes(value), options?.httpMetadata?.contentType)).body?.cancel();
    },
    async get(key) {
      const res = await request("GET", key, {}, undefined, undefined, true);
      if (res.status === 404) {
        await res.body?.cancel();
        return null;
      }
      const length = res.headers.get("content-length");
      const size = Number(length);
      const httpEtag = res.headers.get("etag");
      if (!res.body || length === null || !Number.isSafeInteger(size) || size < 0 || !httpEtag) {
        await res.body?.cancel();
        throw new Error("Object storage response missing object metadata");
      }
      const contentType = res.headers.get("content-type") ?? undefined;
      return { body: res.body, size, httpEtag, httpMetadata: { contentType } };
    },
    async delete(key) {
      await (await request("DELETE", key, {}, undefined, undefined, true)).body?.cancel();
    },
    async createMultipartUpload(key, options) {
      const response = await request("POST", key, { uploads: "" }, undefined, options?.httpMetadata?.contentType);
      return { uploadId: uploadID(await response.text()) };
    },
    resumeMultipartUpload,
  };
}

export function configuredCloudStore(vars: Record<string, string | undefined>): ObjectStore | null {
  const backend = vars.OBJECT_STORE ?? "disk";
  if (backend === "disk") return null;
  if (backend !== "s3" && backend !== "gcs") throw new Error("OBJECT_STORE must be disk, gcs, or s3");
  const bucket = vars.OBJECT_BUCKET?.trim();
  const accessKey = vars.OBJECT_ACCESS_KEY?.trim();
  const secretKey = vars.OBJECT_SECRET_KEY?.trim();
  const region = vars.OBJECT_REGION || (backend === "gcs" ? "auto" : "us-east-1");
  if (!bucket || !/^[a-z0-9][a-z0-9._-]+$/.test(bucket) || !accessKey || !secretKey) {
    throw new Error("Set OBJECT_BUCKET, OBJECT_ACCESS_KEY, and OBJECT_SECRET_KEY for cloud storage");
  }
  if (!/^[a-z0-9-]+$/.test(region)) throw new Error("Invalid OBJECT_REGION");
  const endpoint = new URL(vars.OBJECT_ENDPOINT || (backend === "gcs"
    ? "https://storage.googleapis.com"
    : "https://s3." + region + ".amazonaws.com"));
  if (endpoint.username || endpoint.password || endpoint.pathname !== "/" || endpoint.search || endpoint.hash ||
      !["http:", "https:"].includes(endpoint.protocol)) {
    throw new Error("OBJECT_ENDPOINT must be an HTTP(S) origin");
  }
  if (endpoint.protocol === "http:" && vars.OBJECT_ALLOW_INSECURE_HTTP !== "true") {
    throw new Error("Cloud object storage requires HTTPS unless OBJECT_ALLOW_INSECURE_HTTP=true");
  }
  return cloudObjectStore({ endpoint, bucket, region, accessKey, secretKey, sessionToken: vars.OBJECT_SESSION_TOKEN });
}
