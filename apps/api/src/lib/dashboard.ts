import { normalizeTag, tagCatalog } from "./tags";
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
  tags?: string[];
  availableTags?: string[];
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
  tags: string;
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

  const tags = [...new Set(params.getAll("tag").map(normalizeTag).filter((t): t is string => !!t))].slice(0, 12);
  for (const tag of tags) {
    where += " AND EXISTS (SELECT 1 FROM json_each(artifacts.tags) WHERE value = ?)";
    args.push(tag);
  }
  const requested = Number(params.get("page"));
  const readPage = (page: number) => db.prepare(
    `SELECT id, filename, title, tags, mime, visibility, share_token, created_at, expires_at, size_bytes,
            password_hash IS NOT NULL AS locked
     FROM artifacts WHERE ${where} ORDER BY ${orderBy[sort]}, id DESC LIMIT ? OFFSET ?`,
  ).bind(...args, PAGE_SIZE, (page - 1) * PAGE_SIZE).all<ArtifactRow>();

  // Only later pages need the filtered count before their offset can be clamped.
  const [usage, filtered, first, catalog] = await Promise.all([
    accountUsage(db, accountId, now),
    tags.length || q || visibility !== "all"
      ? db.prepare(`SELECT COUNT(*) AS n FROM artifacts WHERE ${where}`).bind(...args).first<{ n: number }>()
      : null,
    Number.isSafeInteger(requested) && requested > 1 ? null : readPage(1),
    tagCatalog(db, { account_id: accountId }),
  ]);
  const matches = filtered?.n ?? usage.count;
  const last = Math.max(1, Math.ceil(matches / PAGE_SIZE));
  const page = first ? 1 : Math.min(requested, last);
  const browse: DashboardBrowse = { q, visibility, sort, page, matches, total: usage.count };
  if (catalog.tags.length || tags.length) {
    browse.tags = tags;
    browse.availableTags = [...new Set([...tags, ...catalog.tags])];
  }
  const rows = first ?? await readPage(page);

  const artifacts = (rows.results ?? []).map((row) => ({
    id: row.id,
    filename: row.filename,
    title: row.title,
    tags: JSON.parse(row.tags),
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
