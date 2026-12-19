import type { SqlDatabase } from "../ports";
import { accountUsage, artifactUrls, formatBytes } from "./device";
import { iso } from "./ids";

export const PAGE_SIZE = 24;
export const visibilityOptions = { all: "All visibility", public: "Public", private: "Private", secret: "Secret" };
export const sortOptions = { newest: "Newest first", oldest: "Oldest first", expiry: "Expiring first", size: "Largest first", name: "Name" };
const orderBy: Record<keyof typeof sortOptions, string> = {
  newest: "created_at DESC",
  oldest: "created_at ASC",
  name: "COALESCE(NULLIF(title, ''), filename) COLLATE NOCASE ASC",
  expiry: "expires_at ASC",
  size: "size_bytes DESC",
};

export interface DashboardBrowse {
  q: string;
  visibility: keyof typeof visibilityOptions;
  sort: keyof typeof sortOptions;
  page: number;
  matches: number;
  total: number;
}

interface ArtifactRow {
  id: string;
  filename: string;
  title: string | null;
  mime: string;
  visibility: string;
  share_token: string | null;
  expires_at: number;
  created_at: number;
  size_bytes: number;
  locked: number;
}

export async function browseArtifacts(db: SqlDatabase, accountId: string, base: string, params: URLSearchParams) {
  const q = (params.get("q") ?? "").trim().slice(0, 200);
  const access = params.get("visibility");
  const visibility = access === "public" || access === "private" || access === "secret" ? access : "all";
  const sortBy = params.get("sort");
  const sort = sortBy === "expiry" || sortBy === "size" || sortBy === "oldest" || sortBy === "name" ? sortBy : "newest";
  const now = Date.now();
  const args: (string | number)[] = [accountId, now];
  let where = "account_id = ? AND expires_at > ?";
  if (q) {
    where += " AND (instr(lower(filename), lower(?)) > 0 OR instr(lower(title), lower(?)) > 0)";
    args.push(q, q);
  }
  if (visibility !== "all") {
    where += " AND visibility = ?";
    args.push(visibility);
  }

  const usage = await accountUsage(db, accountId, now);
  let matches = usage.count;
  if (q || visibility !== "all") {
    const result = await db.prepare(`SELECT COUNT(*) AS n FROM artifacts WHERE ${where}`)
      .bind(...args)
      .first<{ n: number }>();
    matches = result?.n ?? 0;
  }

  const requested = Number(params.get("page"));
  const last = Math.max(1, Math.ceil(matches / PAGE_SIZE));
  const page = Number.isSafeInteger(requested) && requested > 0 ? Math.min(requested, last) : 1;
  const browse: DashboardBrowse = { q, visibility, sort, page, matches, total: usage.count };
  const rows = await db.prepare(
    `SELECT id, filename, title, mime, visibility, share_token, created_at, expires_at, size_bytes,
            password_hash IS NOT NULL AS locked
     FROM artifacts WHERE ${where} ORDER BY ${orderBy[sort]}, id DESC LIMIT ? OFFSET ?`,
  ).bind(...args, PAGE_SIZE, (page - 1) * PAGE_SIZE).all<ArtifactRow>();

  const artifacts = (rows.results ?? []).map((row) => ({
    id: row.id,
    filename: row.filename,
    title: row.title,
    mime: row.mime,
    visibility: row.visibility,
    ...artifactUrls(base, row.id, row.filename, {
      shareToken: row.visibility === "secret" ? row.share_token : null,
    }),
    expires_at: iso(row.expires_at),
    createdAt: row.created_at,
    password_protected: Boolean(row.locked),
    sizeBytes: row.size_bytes,
    sizeLabel: formatBytes(row.size_bytes),
  }));
  return { artifacts, browse, used: usage.bytes };
}
