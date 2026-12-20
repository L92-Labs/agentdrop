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
  heroTitle: "Drop a file.",
  heroAccent: "Share a link.",
  heroLead:
    "Your AI agent uploads screenshots, reports or demos through the CLI, API or MCP. It sends you a link in chat. Open it in your browser and tell the agent what to change.",
  /** Same-origin stylesheet with bundled fonts. Empty uses system fallbacks. */
  fontsUrl: "/assets/workspace-fonts-v1.css",
  fonts: {
    display: "Bricolage,system-ui,sans-serif",
    body: "Manrope,system-ui,sans-serif",
    mono: "ui-monospace,'Courier New',monospace",
  },
  colors: {
    bg: "#f6f9ff",
    surface: "#ffffff",
    border: "#d6e0f0",
    text: "#102044",
    textMuted: "#516181",
    accent: "#2758ef",
    link: "#194bcf",
  },
} as const;
