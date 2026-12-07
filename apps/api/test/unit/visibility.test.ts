import { describe, expect, it } from "vitest";
import { loadVisibilityPolicy } from "../../src/config";
import { normalizeVisibility } from "../../src/lib/upload";

const ALL = ["private", "secret", "public"];

/** Config slice normalizeVisibility reads, built from raw env vars. */
const policy = (env: Record<string, string>, accessEnabled = true) => ({
  accessEnabled,
  visibility: loadVisibilityPolicy(env),
});

describe("visibility policy from env", () => {
  it("defaults to public, every visibility allowed, most private first", () => {
    expect(loadVisibilityPolicy({})).toEqual({ defaultVisibility: "public", allowed: ALL });
  });

  it("parses the allow-list case-insensitively, in canonical order", () => {
    expect(loadVisibilityPolicy({ ALLOWED_VISIBILITIES: " Public , SECRET " })).toEqual({
      defaultVisibility: "public",
      allowed: ["secret", "public"],
    });
  });

  it("applies a valid default", () => {
    expect(loadVisibilityPolicy({ DEFAULT_VISIBILITY: "Secret" }).defaultVisibility).toBe("secret");
  });

  it("falls back to the most private allowed visibility when the default is not allowed", () => {
    expect(loadVisibilityPolicy({ ALLOWED_VISIBILITIES: "public,private", DEFAULT_VISIBILITY: "secret" })).toEqual({
      defaultVisibility: "private",
      allowed: ["private", "public"],
    });
  });

  it("blocks uploads when no configured visibility is recognized", () => {
    expect(loadVisibilityPolicy({ ALLOWED_VISIBILITIES: "publc" }).allowed).toEqual([]);
  });

  it("selects the most private allowed fallback for an invalid default", () => {
    expect(loadVisibilityPolicy({ DEFAULT_VISIBILITY: "open" }).defaultVisibility).toBe("private");
  });
});

describe("normalizeVisibility under a policy", () => {
  it("an empty request takes the instance default", () => {
    expect(normalizeVisibility(null, true, policy({ DEFAULT_VISIBILITY: "secret" }))).toEqual({
      ok: true,
      visibility: "secret",
    });
  });

  it("rejects an unknown explicit visibility", () => {
    expect(normalizeVisibility("bogus", true, policy({}))).toMatchObject({
      ok: false,
      error: "visibility_not_allowed",
    });
  });

  it("rejects an explicit visibility the instance does not allow (no silent fallback)", () => {
    expect(normalizeVisibility("private", true, policy({ ALLOWED_VISIBILITIES: "public" }))).toMatchObject({
      ok: false,
      error: "visibility_not_allowed",
    });
  });

  it("rejects a default an unlinked device cannot use, instead of publishing", () => {
    expect(normalizeVisibility(null, false, policy({ DEFAULT_VISIBILITY: "private" }))).toMatchObject({
      ok: false,
      error: "private_requires_claimed_device",
    });
  });

  it("an unlinked device can use a public default", () => {
    expect(normalizeVisibility(null, false, policy({}))).toEqual({ ok: true, visibility: "public" });
  });
});
