import { baseStyles } from "./base-css";

/** Public routes add content layouts to the same foundation as the workspace. */
export function sharedStyles(): string {
  return `
${baseStyles}
.shell{min-height:100dvh;display:flex;flex-direction:column}
main{flex:1;padding-top:44px;overflow-wrap:anywhere}
.topbar-logout{justify-self:end}
h1 svg{flex:none}
.lead,.password-gate p{max-width:68ch;margin-top:15px;font-size:17px}
.stack-top,.password-gate form{margin-top:24px}
.section-title{margin:44px 0 16px;font-size:32px}
.section-title::first-letter,.spec-term::first-letter{text-transform:uppercase}
code,pre,.endpoint-path,.endpoint-method,.code-display,.error-code{font-family:var(--mono)}
code{font-size:.93em}
.meta-note,.meta-links{margin-top:16px;font-size:14px}
.meta-links a,.md-body a{color:var(--link)}
.languages{display:flex;justify-content:flex-end;gap:14px;flex-wrap:wrap;font-size:14px}
.languages a{padding-block:8px;text-decoration:none;color:var(--quiet)}
.languages a[aria-current],.languages a:hover{color:var(--link);text-decoration:underline}
.storage-note{background:var(--soft);padding:18px 22px;border-radius:14px;margin-top:16px}
.storage-note p{margin-top:4px}
.hero-split{display:grid;grid-template-columns:1.1fr 1fr;gap:5%;align-items:center;margin:22px 0 54px}
.hero-copy h1{display:block;font-size:clamp(42px,5.5vw,78px);text-wrap:balance}
.hero-aside{min-width:0;text-align:center;background:radial-gradient(#2758ef23 1px,transparent 1px) center/16px 16px}
.hero-aside svg{display:block;width:min(100%,405px);margin:auto}
.hero-copy h1 em{display:block;color:var(--blue);font-style:normal}
.hero-copy .lead{max-width:40ch}
@media(max-width:960px){.hero-aside svg{width:min(100%,250px)}}
.hero-actions,.demo-controls,.viewer-actions,.badge-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.hero-actions{margin-top:24px}
.terminal,.prompt-panel{background:var(--ink);color:var(--cream);padding:26px;border-radius:14px;overflow:auto}
.terminal-label,.spec-term,.endpoint-method{font-weight:800}
.terminal-label{color:var(--sky);font:700 13px var(--mono);text-transform:uppercase;letter-spacing:.08em}
.terminal-label:before{content:"● ● ●";margin-right:18px}
.terminal pre.code { overflow-x: visible; width: max-content; min-width: 100%; }
.code,.prompt-text{font-size:14px;line-height:1.8;margin:18px 0 0}
.prompt{color:var(--sky)}
.prompt-source,.sr-only{position:absolute;width:1px;height:1px;clip-path:inset(50%);overflow:hidden}
.prompt-copy,.prompt-copy:hover{background:var(--sky);color:var(--ink)}
.prompt-copy:hover{background:#cee6ff}
.prompt-text{white-space:pre-wrap;overflow:auto;max-height:24rem}
.prompt-text:focus-visible,.terminal:focus-visible{outline:3px solid var(--sky);outline-offset:-4px}
.spec-list{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));padding:0;list-style:none}
.spec-list,.endpoint{background:var(--cream);border:1px solid var(--stroke);border-radius:14px}
.spec-list li,.endpoint{padding:21px}
.spec-list li+li{border-left:1px solid var(--stroke)}
.spec-term{display:block;font:750 22px var(--display);letter-spacing:-.04em}
.spec-desc,.endpoint-desc{margin-top:7px}
.setup-section{scroll-margin-top:24px}
.lead-spaced{margin-bottom:18px}
.endpoint+.endpoint{margin-top:10px}
.endpoint-method{display:inline-block;background:var(--soft);color:var(--link);text-transform:uppercase;font-size:12px;padding:4px 9px;border-radius:18px}
.endpoint-path{margin-left:6px}
.demo-controls{margin-top:18px}
.demo-controls select,#pw{background:var(--cream);border:1px solid var(--field-edge);border-radius:12px;padding:10px 14px;font-size:16px}
.container-narrow{max-width:500px;margin:5vh auto;padding:clamp(20px,4vw,40px)}
.container-narrow h1{display:block;font-size:clamp(32px,5vw,46px);letter-spacing:-.05em}
#pw{display:block;width:100%;margin-bottom:12px}
.code-display,.error-code{color:var(--link);font-size:28px;font-weight:700}
.code-display{margin-top:20px;text-align:center;background:var(--soft);border-radius:16px;padding:18px}
.notice-danger,.password-gate .error{color:#963621;background:#ffe0d7;padding:12px;border-radius:12px}
#card{padding:0;box-shadow:none}
.turnstile-wrap{overflow:auto}

/* Keep actions reachable without clipping wide images or code. */
.viewer-toolbar {
  position: sticky;top:0;z-index:2;display:flex;align-items:center;justify-content:space-between;
  gap:18px;padding:18px 0;background:var(--paper);border-bottom:1px solid var(--stroke);margin-bottom:22px
}
.container>.viewer-toolbar{margin-top:-18px}
.viewer-title{min-width:0}
.viewer-title h1{display:block;padding-bottom:.1em;font-size:clamp(28px,3.3vw,48px);letter-spacing:-.05em}
.viewer-title h1.collapsed{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
#title-toggle{padding:0;text-decoration:underline;color:var(--link)}
.viewer-toolbar:has(#title-toggle[aria-expanded=true]){position:static}
.viewer-actions{flex-shrink:0;max-width:100%}
@media(min-width:681px){.viewer-actions{max-width:52%;justify-content:flex-end}}
.badge-row{margin-top:12px;gap:6px}
.viewer-stage{background:var(--cream);border-radius:14px;border:1px solid var(--stroke);overflow:hidden}
.viewer-stage>img,.viewer-stage>video{display:block;margin:auto;max-width:100%;height:auto}
.viewer-stage>video{width:100%;max-height:80dvh;background:var(--ink)}
.viewer-stage iframe{display:block;border:0;width:100%;height:80dvh;background:white}
.stage-empty,.stage-file-object{display:grid;justify-items:center;align-content:center;gap:24px;min-height:300px;text-align:center;padding:24px}
.stage-empty audio{width:min(100%,420px)}
.file-glyph{display:grid;place-items:end start;width:110px;aspect-ratio:4/5;padding:14px;background:linear-gradient(45deg,transparent 82%,#694de8 82%),var(--ink);color:var(--sky);border-radius:12px;font:800 22px var(--display);text-transform:uppercase}
.file-name{font-weight:800;color:var(--ink)}
.md-body{max-width:850px;padding:clamp(18px,4vw,54px);margin:auto;font-size:16px;line-height:1.7}
.md-body h1{display:block;font-size:2.3em;letter-spacing:-.04em}
.md-body :is(h1,h2,h3){margin:1.3em 0 .6em}
.md-body>:first-child{margin-top:0}
.md-body p{color:inherit;margin:.65em 0}
.md-body img{max-width:100%;height:auto}
.md-body code{background:#efefe7;border-radius:6px;padding:2px 5px}
.md-code{background:var(--ink);color:var(--cream);overflow:auto;padding:18px;border-radius:14px}
.md-code code{background:none;padding:0}
@media(max-width:960px){
  .hero-split{grid-template-columns:100%;gap:30px;margin-top:0}
  .spec-list{grid-template-columns:1fr 1fr}
  .spec-list li:nth-child(3){border-left:0}
  .spec-list li:nth-child(n+3){border-top:1px solid var(--stroke)}
}
@media(max-width:680px){
  main{padding-top:26px}
  .viewer-toolbar{position:static;flex-direction:column;align-items:stretch;gap:14px;margin-bottom:15px;padding:14px 0}
  .viewer-actions .btn{flex:auto;padding-inline:10px}
  .viewer-stage{border-radius:14px}
  .viewer-stage iframe{height:74dvh}
  .terminal,.prompt-panel,.card{padding:18px}
  .spec-list{display:block}
  .spec-list li+li{border-left:0;border-top:1px solid var(--stroke)}
  .hero-actions .btn,.demo-controls .btn{flex:auto}
  .topbar-logout{padding-inline:10px;font-size:12px}
}
@media(max-height:520px){.viewer-toolbar{position:static}}
`;
}
