import { BRAND } from "../brand";

const { colors, fonts } = BRAND;

export const baseStyles = `
:root{
  --field-edge:#787970;--ink:${colors.text};--paper:${colors.bg};--cream:${colors.surface};
  --blue:${colors.accent};--link:${colors.link};--sky:#acd4ff;--soft:#e6efff;--quiet:${colors.textMuted};--stroke:${colors.border};
  --ease:cubic-bezier(.23,.84,.24,1);--display:${fonts.display};--mono:${fonts.mono}
}
*{box-sizing:border-box}
body{margin:0;background:var(--paper);color:var(--ink);font:550 15px/1.5 ${fonts.body};font-variant-numeric:tabular-nums}
button,input,select{font:inherit;color:inherit}
button,select,summary,input[type=checkbox],input[type=radio]{cursor:pointer}
button,summary{border:0;background:none;display:inline-flex;align-items:center;justify-content:center;gap:9px;font-weight:750;border-radius:10px;padding:0 16px;min-height:42px;transition:transform .2s var(--ease),background-color .2s var(--ease),box-shadow .2s var(--ease)}
button:active,summary:active{transform:scale(.97)}
button:hover,summary:hover{background:#1616170a}
:focus-visible{outline:3px solid var(--blue);outline-offset:4px}
[hidden]{display:none!important}
::selection{background:var(--sky);color:var(--ink)}
h1,h2,h3,p{margin:0}
h1,h2,h3,.brand,.amount{font-family:${fonts.body};font-weight:800;line-height:1.05}
h1{font-size:clamp(42px,4.4vw,60px);letter-spacing:-.048em;display:flex;align-items:flex-start;gap:6px}

h2{font-size:27px;letter-spacing:-.045em}
h3{font-size:20px;letter-spacing:-.03em}
p,small{color:var(--quiet)}
small{font-size:13px;display:block;font-weight:550}
.icon{width:19px;height:19px;display:inline-block;flex:none;stroke:currentColor;fill:none;stroke-width:1.65;stroke-linecap:round;stroke-linejoin:round;vertical-align:middle}
.wrap{width:min(1160px,91%);margin-inline:auto}
.skip{position:fixed;left:12px;top:12px;z-index:10;background:var(--ink);color:var(--cream);padding:12px 20px;border-radius:32px;transform:translateY(-160%)}
.skip:focus{transform:none}
.action-error{font-size:14px;color:#872b19;flex-basis:100%;overflow-wrap:anywhere}
[aria-busy=true] button{cursor:progress}
html{scrollbar-gutter:stable}
header{background:var(--cream);border-bottom:1px solid var(--stroke);position:relative;z-index:4}
.row,.brand,.actions,.avatar,.save,.user,.figure,.tool,.nav{display:flex;align-items:center}
.row{justify-content:space-between;gap:16px}
.bar{min-height:76px;display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;gap:12px}
.brand{min-width:0;justify-self:start;overflow-wrap:anywhere;font:800 27px var(--display);gap:9px;letter-spacing:-.055em}
.brand svg{width:35px;flex:none;color:var(--blue)}
.nav{align-self:stretch}
.nav a{position:relative;min-height:44px;height:100%;font-size:15px;padding:0 20px;color:var(--quiet);font-weight:700}
.nav a:is(:hover,[aria-current]){color:var(--blue);background:none}
.nav a[aria-current]:after{content:"";position:absolute;inset:auto 12px -1px;height:3px;background:var(--blue);view-transition-name:tab-line}
.account-tools{display:flex;align-items:center;justify-content:flex-end;gap:12px}
.locale{position:relative;display:grid;place-items:center;min-width:44px;min-height:44px;font-weight:750;font-size:13px;color:var(--quiet);border-radius:9px}
.locale:hover{background:var(--soft)}
.locale:focus-within{outline:3px solid var(--blue)}
.locale select{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;font-size:16px}
@media(max-width:970px){.identity summary span:not(.avatar){display:none}.account-tools{gap:4px}}
@media(max-width:390px){.workspace-link{max-width:82px;overflow-wrap:anywhere}.bar .brand{font-size:19px;gap:4px}.bar .brand svg{width:24px}}
.identity,.workspace-link,.bar>.topbar-logout{justify-self:end;position:relative}
.identity summary,.workspace-link{display:flex;align-items:center;gap:9px;padding:0 4px;font-size:14px;text-decoration:none;min-height:44px;font-weight:750}
.identity summary::-webkit-details-marker{display:none}
.identity summary i{border:solid currentColor;border-width:0 1.8px 1.8px 0;transform:rotate(45deg);width:7px;height:7px;margin:-3px 3px 0}
.identity:has([aria-current]) summary{color:var(--blue)}
.identity[open] summary i{transform:rotate(225deg);margin-top:4px}
.avatar{width:36px;height:36px;border-radius:50%;justify-content:center;background:var(--soft);color:#1c428c;font-size:13px;font-weight:800;flex:none}
.account-panel{position:absolute;right:0;top:calc(100% + 7px);width:min(260px,88vw);padding:8px;background:var(--cream);border:1px solid var(--stroke);box-shadow:0 10px 32px #1020441c;border-radius:14px;font-size:14px}
.account-panel strong,.account-panel small{display:block;padding:0 12px;overflow-wrap:anywhere}
.account-panel strong{margin-top:8px}
.account-panel small{margin:3px 0 8px;padding-bottom:12px;border-bottom:1px solid var(--stroke)}
.account-panel a{display:flex;text-decoration:none;min-height:44px;align-items:center;justify-content:flex-start;padding:0 12px;border-radius:8px;font-weight:650;border:none}
.account-panel a:is(:hover,[aria-current]){background:var(--soft);color:var(--link)}
@view-transition{navigation:auto}
@media(prefers-reduced-motion:no-preference){
  ::view-transition-group(*){animation-duration:160ms}
  header{view-transition-name:site-header}
  .navigating header:after{position:absolute;content:"";height:2px;bottom:-1px;left:0;width:100%;background:var(--blue);transform:scaleX(0);transform-origin:left;animation:pending 2s 100ms ease-out forwards}
  @keyframes pending{to{transform:scaleX(.9)}}
}
@media(prefers-reduced-motion:reduce){::view-transition-group(*),::view-transition-old(*),::view-transition-new(*){animation:none!important}}
.frame{padding:1px;background:var(--stroke);border-radius:17px}
.card{border-radius:16px;background:var(--cream);box-shadow:inset 0 1px #fff,0 0 0 1px #19192013,0 1px 4px #1919200a;padding:29px 32px 30px;min-width:0}
.foot{display:flex;align-items:center;flex-wrap:wrap;padding:16px 0 20px;margin-top:24px;color:var(--quiet);font-size:13px;border-top:1px solid var(--stroke)}
.foot a{display:inline-flex;align-items:center;min-height:36px;color:inherit;text-decoration:none;font-weight:700}
.foot a:hover{color:var(--link);text-decoration:underline}
.foot a:before,.limit-list li+li:before{content:"";width:3px;height:3px;background:currentColor;border-radius:50%;margin:0 12px;opacity:.65}
.foot b{font-family:var(--display)}
#toast{position:fixed;z-index:5;bottom:28px;left:50%;background:var(--ink);color:var(--cream);border-radius:21px;padding:14px 22px;box-shadow:0 8px 24px #25252524;opacity:0;transform:translate(-50%,10px);pointer-events:none;transition:opacity .2s var(--ease),transform .3s var(--ease);max-width:90%;width:max-content}
#toast.show{transform:translate(-50%,0);opacity:1}
@media(prefers-reduced-motion:reduce){*,*:before,*:after{transition:none!important;animation:none!important}}
/* Shared controls */
a{color:inherit;text-underline-offset:3px}
.brand,.storedLink,nav a,.btn{text-decoration:none}
nav a,.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;font-weight:750;border-radius:10px}

button:disabled,input:disabled{opacity:.48;cursor:not-allowed}
.notice,#policyNote:not(:empty){padding:12px 16px;background:var(--soft);color:var(--link);border-radius:12px;margin-bottom:18px}
.btn{padding:0 17px;min-height:42px;line-height:1.2;font-size:14px;border:1px solid #19192035}
.btn:hover{border-color:var(--ink)}
.btn-primary{background:var(--blue);color:white;border-color:var(--blue)}
.btn-primary:hover{background:var(--link)}
.btn-danger{color:#963621;border-color:#c98474}
.btn-danger:hover{background:#ffe0d7}
.btn-block{width:100%}
.badge,.artifact-size{display:inline-flex;border-radius:20px;font-size:12px;font-weight:700;background:#eef3fa;padding:4px 10px}
.badge-private{background:#e6defd;color:#443589}
.badge-public{background:var(--soft);color:#164398}
@media(max-width:1040px){.wrap{width:94%}.card{padding:24px 22px}}
@media(max-width:845px){.card{padding:26px}.wrap{width:92%}.nav a{padding:0 12px}.brand{font-size:24px}}
@media(max-width:680px){
  .wrap{width:calc(100% - 32px)}
  .bar{grid-template-columns:minmax(0,1fr) auto;gap:0;padding-top:10px}
  .brand{font-size:22px;gap:6px}.brand svg{width:28px}
  .nav{grid-column:1/-1;grid-row:2;justify-content:center;flex-wrap:wrap}
  .nav a{font-size:14px;padding:0 16px;min-height:48px}
  .identity summary span:not(.avatar){display:none}
  .workspace-link{font-size:12px}
  h1{font-size:clamp(34px,10vw,46px)}
  .foot{margin-top:18px;padding:12px 0}.foot a:before{margin:0 8px}
}
@media(max-width:365px){.nav a{padding-inline:10px}.card{padding-inline:12px}}
`;
