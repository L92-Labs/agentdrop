import { BRAND } from "../brand";

export const copy = {
  en: {
    home: "Home", files: "Artifacts", workspace: "Workspace", language: "Language",
    title: BRAND.heroTitle, accent: BRAND.heroAccent, lead: BRAND.heroLead,
    open: "Open artifacts", setup: "Set up this machine", demo: "Try the demo", paused: "New uploads are paused.",
    how: "From your agent to you", steps: [
      ["Ask", "“Run the tests and send me the report.”"],
      ["Upload", "Your agent saves the file with a command or an API call."],
      ["Review", "Open the link, check the result and reply in the same chat."],
      ["Find it later", "Filter by project, file type or stage in Artifacts."],
    ],
    storage: "Temporary or longer-term storage", days: "days by default", linked: "days for linked devices", max: "days maximum", per: "per file",
    kicker: "Quick setup", machine: "Connect your coding agent",
    install: "Paste the setup into your agent. It installs the skill, creates a token for this machine and checks the connection.",
    copy: "Copy skill setup", copied: "Setup prompt copied", prompt: "Setup prompt", more: "Show the full prompt",
    paths: "Three ways in", example: "Example upload command", source: "source", footer: BRAND.footer,
    ways: [
      ["Script", "Any shell or CI job uploads with one HTTP call."],
      ["Skill", "Teaches your agent to upload, tag and send you the link."],
      ["MCP", "Optional remote endpoint. Use the device token as a Bearer token."],
    ],
  },
  fr: {
    home: "Accueil", files: "Fichiers", workspace: "Espace", language: "Langue",
    title: "L’IA envoie.", accent: "Vous vérifiez.", lead: "Votre agent IA dépose une capture, un rapport ou une démo via la CLI, l’API ou MCP. Il vous envoie un lien dans la conversation. Ouvrez-le dans votre navigateur et indiquez les changements souhaités.",
    open: "Voir les fichiers", setup: "Configurer cette machine", demo: "Essayer la démo", paused: "Les envois sont suspendus.",
    how: "De votre agent à vous", steps: [
      ["Demandez", "« Lance les tests et envoie-moi le rapport. »"],
      ["Envoi", "L’agent dépose le fichier avec une commande ou un appel API."],
      ["Vérifiez", "Ouvrez le lien, vérifiez le résultat et répondez dans la conversation."],
      ["Retrouvez vos fichiers", "Filtrez par projet, type de fichier ou étape."],
    ],
    storage: "Stockage temporaire ou prolongé", days: "jours par défaut", linked: "jours pour les appareils associés", max: "jours maximum", per: "par fichier",
    kicker: "Configuration rapide", machine: "Connectez votre agent",
    install: "Collez l’instruction dans votre agent. Il installe la compétence, crée un jeton pour cette machine et vérifie la connexion.",
    copy: "Copier la configuration", copied: "Instruction copiée", prompt: "Instruction de configuration", more: "Afficher l’instruction complète",
    paths: "Trois façons de se connecter", example: "Exemple d’envoi", source: "code source", footer: "hébergement de fichiers · un jeton par machine",
    ways: [
      ["Script", "Un terminal ou une tâche CI envoie un fichier en un appel HTTP."],
      ["Compétence", "Apprend à l’agent à envoyer, étiqueter et partager le lien."],
      ["MCP", "Point d’accès distant facultatif, avec le jeton de l’appareil en Bearer."],
    ],
  },
  "zh-TW": {
    home: "首頁", files: "檔案", workspace: "工作區", language: "語言",
    title: "AI 傳檔，", accent: "你來驗收。", lead: "AI 代理程式透過 CLI、API 或 MCP 上傳螢幕截圖、報告或展示檔，再把連結傳到對話中。用瀏覽器開啟，就能告訴它哪裡需要修改。",
    open: "查看檔案", setup: "設定這台裝置", demo: "試用示範", paused: "已暫停上傳。",
    how: "與 AI 協作的流程", steps: [
      ["提出需求", "「請執行測試，然後把報告傳給我。」"],
      ["上傳檔案", "AI 代理程式透過指令或 API 上傳檔案。"],
      ["查看成果", "開啟連結，確認結果後直接在原本的對話中回覆。"],
      ["找回檔案", "依專案、檔案類型或進度篩選檔案。"],
    ],
    storage: "短期或較長期儲存", days: "天（預設）", linked: "天（已連結裝置）", max: "天（最長期限）", per: "（單一檔案上限）",
    kicker: "快速設定", machine: "連接你的 AI 代理程式",
    install: "把設定提示詞貼給 AI 代理程式，它會安裝技能、為這台裝置建立權杖並確認連線。",
    copy: "複製技能設定", copied: "已複製設定提示詞", prompt: "設定提示詞", more: "顯示完整提示詞",
    paths: "三種連接方式", example: "上傳指令範例", source: "原始碼", footer: "檔案儲存空間 · 每台裝置一組權杖",
    ways: [
      ["指令碼", "任何終端機或 CI 工作都能用一次 HTTP 呼叫上傳。"],
      ["技能", "教 AI 代理程式上傳、加上標籤並把連結傳給你。"],
      ["MCP", "選用的遠端端點，以裝置權杖作為 Bearer 權杖。"],
    ],
  },
};

export type Language = keyof typeof copy;
export function language(value?: string): Language {
  const preferences = (value ?? "").split(",").map(item => {
    const [locale, weight] = item.trim().toLowerCase().split(/;\s*q=/);
    return { code: locale.split("-")[0], weight: Number(weight ?? 1) };
  }).filter(p => p.weight > 0).sort((a, b) => b.weight - a.weight);
  for (const { code } of preferences) {
    if (code === "zh") return "zh-TW";
    if (code === "fr" || code === "en") return code;
  }
  return "en";
}
