import { describe, expect, it } from "vitest";
import { loadConfig, type AppEnv } from "../../src/config";
import { setupPrompt, skillMarkdown } from "../../src/lib/skill";

describe("skill", () => {
  const base = "http://localhost";

  it("skillMarkdown includes frontmatter and base URL", () => {
    const md = skillMarkdown(loadConfig({ PUBLIC_BASE_URL: base, MAX_FILE_MB: "50" } as AppEnv));
    expect(md).toMatch(/^---\nname: agentdrop/);
    expect(md).toContain(base);
    expect(md).toContain("upload_artifact");
    expect(md).toContain("list_tags");
    expect(md).toContain("agentdrop tags");
    expect(md).toContain("Markdown + local images");
    expect(md).toContain("agentdrop upload ./report.md");
    expect(md).toContain("Limits on this instance");
    expect(md).toContain("Max file: **50MB**");
    expect(md).toContain("private links are unavailable");
    expect(md).toContain("share rotate");
    expect(md).toContain("agentdrop expires");
    expect(md).toContain("set_expiry");
  });

  it("preserves the CLI fallback schema and enrollment mode in every language", () => {
    for (const enrolled of [false, true]) {
      const commands = (["en", "fr", "zh-TW"] as const).map(lang =>
        setupPrompt(base, enrolled, lang).split("`").find(part => part.includes("jq -e --arg base")),
      );
      expect(new Set(commands).size).toBe(1);
      expect(commands[0]).toContain(`--arg base "${base}"`);
      expect(commands[0]).toContain("{device_token: .device_token, device_id: .device_id, base_url: $base}");
      expect(commands[0]).toContain("chmod 600 ~/.agentdrop/token.json");
      expect(commands[0]?.includes("X-Enroll-Token")).toBe(enrolled);
    }
  });

  it("setupPrompt references skill.md and token path", () => {
    for (const lang of ["en", "fr", "zh-TW"] as const) {
      const text = setupPrompt(base, true, lang);
      for (const command of ["agentdrop tags", "agentdrop status", "X-Enroll-Token", "agentdrop init", "/skill.md"])
        expect(text).toContain(command);
    }
    const prompt = setupPrompt(base);
    expect(prompt).toContain(`${base}/skill.md`);
    expect(prompt).toContain("~/.agents/skills/agentdrop/SKILL.md");
    expect(prompt).toContain("/api/v1/device/init");
  });
});
