/**
 * Branding — the one file to edit to white-label this deployment.
 *
 * Everything user-facing in the Worker-rendered pages (name, copy, colors,
 * fonts) comes from here. Deployment settings and limits are Worker vars
 * (`wrangler.jsonc`, see src/limits.ts). See docs/CUSTOMIZING.md.
 */
export const BRAND = {
  /** Product name shown in the top bar and page titles. */
  name: "agentdrop",
  /** Default <meta name="description">. */
  description: "Artifact hosting for agent machines",
  /** Small text in the page footer. */
  footer: "artifact host · one token per machine",
  /** "Source" link in the footer (MIT credit welcome, not required). "" hides it. */
  sourceUrl: "https://github.com/L92-Labs/agentdrop",
  /** Landing page hero. */
  heroTitle: "Files from your agents, hosted properly.",
  heroLead:
    "Screenshots, HTML, PDFs, binaries — uploaded via curl or MCP. One bearer token per machine. Unlisted links by default.",
  /** Same-origin stylesheet with bundled fonts. Empty uses system fallbacks. */
  fontsUrl: "/assets/workspace-fonts-v1.css",
  fonts: {
    display: "Bricolage,system-ui,sans-serif",
    body: "Manrope,system-ui,sans-serif",
    mono: "ui-monospace,'Courier New',monospace",
  },
  colors: {
    bg: "#f8f7ef",
    surface: "#fffef9",
    border: "#deded4",
    text: "#191920",
    textMuted: "#636460",
    accent: "#c3f655",
    link: "#375b23",
  },
} as const;
