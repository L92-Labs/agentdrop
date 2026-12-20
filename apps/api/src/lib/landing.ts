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
    machine: "New machine", install: "Paste this prompt into your coding agent to install the skill, create a device token and check the connection.",
    copy: "Copy setup prompt", copied: "Setup prompt copied", prompt: "Setup prompt", skill: "Skill source", mcp: "Optional MCP endpoint",
    upload: "Upload from a script", example: "Example upload command", source: "source", footer: BRAND.footer,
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
    machine: "Nouvelle machine", install: "Collez cette instruction dans votre agent pour installer la compétence, créer un jeton et vérifier la connexion.",
    copy: "Copier l’instruction", copied: "Instruction copiée", prompt: "Instruction de configuration", skill: "Source de la compétence", mcp: "Point d’accès MCP facultatif",
    upload: "Envoyer depuis un script", example: "Exemple d’envoi", source: "code source", footer: "hébergement de fichiers · un jeton par machine",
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
    machine: "設定新裝置", install: "將以下提示詞貼給 AI 代理程式，即可安裝技能、建立裝置權杖並確認連線。",
    copy: "複製設定提示詞", copied: "已複製設定提示詞", prompt: "設定提示詞", skill: "技能來源", mcp: "選用的 MCP 端點",
    upload: "使用指令碼上傳", example: "上傳指令範例", source: "原始碼", footer: "檔案儲存空間 · 每台裝置一組權杖",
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
