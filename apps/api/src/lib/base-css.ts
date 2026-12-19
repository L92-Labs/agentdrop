import { BRAND } from "../brand";

const { colors, fonts } = BRAND;

export const baseStyles = `
:root{
  --field-edge:#787970;--ink:${colors.text};--paper:${colors.bg};--cream:${colors.surface};
  --lemon:${colors.accent};--moss:${colors.link};--quiet:${colors.textMuted};--stroke:${colors.border};
  --ease:cubic-bezier(.23,.84,.24,1);--display:${fonts.display};--mono:${fonts.mono}
}
*{box-sizing:border-box}
body{margin:0;background:var(--paper);color:var(--ink);font:550 15px/1.5 ${fonts.body};font-variant-numeric:tabular-nums}
button,input,select{font:inherit;color:inherit}
button,select,summary,input[type=checkbox],input[type=radio]{cursor:pointer}
button,summary{border:0;background:none;display:inline-flex;align-items:center;justify-content:center;gap:9px;font-weight:750;border-radius:50px;padding:0 16px;min-height:42px;transition:transform .2s var(--ease),background-color .2s var(--ease),box-shadow .2s var(--ease)}
button:active,summary:active{transform:scale(.97)}
button:hover,summary:hover{background:#1616170a}
:focus-visible{outline:3px solid #497622;outline-offset:4px}
[hidden]{display:none!important}
::selection{background:var(--lemon);color:var(--ink)}
h1,h2,h3,p{margin:0}
h1,h2,h3,.brand,.amount{font-family:var(--display);font-weight:730;line-height:1.05}
h1{font-size:clamp(54px,5.6vw,84px);letter-spacing:-.065em;display:flex;align-items:flex-start;gap:6px}
h1 svg{width:.49em;margin-top:.04em}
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
header{border-bottom:1px solid #19192024}
.bar,.row,nav,.brand,.identity,.actions,.avatar,.save,.user,.figure,.tool{display:flex;align-items:center}
.bar,.row{justify-content:space-between;gap:16px}
.bar{min-height:92px;display:grid;grid-template-columns:1fr auto 1fr}
.brand{min-width:0;overflow-wrap:anywhere;font-size:32px;font-weight:800;gap:9px;letter-spacing:-.065em}
.brand svg{width:43px}
nav{flex-wrap:wrap;padding:4px;border-radius:50px;background:#eaeae1;box-shadow:inset 0 0 0 1px #1919200a;gap:3px}
nav a{min-height:39px;font-size:14px;padding:0 18px;color:#585953}
nav a[aria-current]{color:var(--cream);background:var(--ink);box-shadow:0 3px 7px #1919201a}
nav a[aria-current] svg{color:var(--lemon)}
.frame{padding:5px;background:#eae9df;border-radius:29px;box-shadow:inset 0 0 0 1px #19192010,0 6px 16px #2d302506}
.card{border-radius:24px;background:var(--cream);box-shadow:inset 0 1px #fff,0 0 0 1px #19192013,0 1px 4px #1919200a;padding:29px 32px 30px;min-width:0}
.foot{padding:34px 0 24px;margin-top:42px;color:var(--quiet);font-size:13px;border-top:1px solid var(--stroke)}
.foot svg{margin-right:6px}
.foot b{font-family:var(--display)}
#toast{position:fixed;z-index:5;bottom:28px;left:50%;background:var(--ink);color:var(--cream);border-radius:21px;padding:14px 22px;box-shadow:0 8px 24px #25252524;opacity:0;transform:translate(-50%,10px);pointer-events:none;transition:opacity .2s var(--ease),transform .3s var(--ease);max-width:90%;width:max-content}
#toast.show{transform:translate(-50%,0);opacity:1}
@media(prefers-reduced-motion:reduce){*,*:before,*:after{transition:none!important;animation:none!important}}
/* Shared controls */
a{color:inherit;text-underline-offset:3px}
.brand,.storedLink,nav a,.btn{text-decoration:none}
nav a,.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;font-weight:750;border-radius:50px}
nav a:not([aria-current]):hover{background:#1919200c}
button:disabled,input:disabled{opacity:.48;cursor:not-allowed}
.notice,#policyNote:not(:empty){padding:12px 16px;background:#e5f5c6;color:var(--moss);border-radius:12px;margin-bottom:18px}
.btn{padding:0 17px;min-height:42px;line-height:1.2;font-size:14px;text-transform:capitalize;border:1px solid #19192035}
.btn:hover{border-color:var(--ink)}
.btn-primary{background:var(--ink);color:var(--cream);border-color:var(--ink)}
.btn-primary:hover{background:#34343c}
.btn-danger{color:#963621;border-color:#c98474}
.btn-danger:hover{background:#ffe0d7}
.btn-block{width:100%}
.badge,.artifact-size{display:inline-flex;border-radius:20px;font-size:12px;font-weight:700;background:#efefe7;padding:4px 10px;text-transform:capitalize}
.badge-private{background:#e6defd;color:#443589}
.badge-public{background:#dff6af;color:#29461f}
@media(max-width:1040px){.wrap{width:94%}.card{padding:24px 22px}}
@media(max-width:845px){.card{padding:26px}.wrap{width:92%}.bar{grid-template-columns:auto auto auto}nav a{padding:0 12px}}
@media(max-width:680px){.wrap{width:calc(100% - 32px)}.bar{grid-template-columns:1fr auto;padding:18px 0 13px;gap:16px}.brand{font-size:27px}.brand svg{width:38px}nav{grid-column:1/-1;grid-row:2;justify-content:space-between;gap:0}nav a{flex:auto;font-size:13px;padding:0 8px;gap:6px;min-height:40px}nav .icon{width:16px}h1{font-size:clamp(39px,11.5vw,54px);gap:3px}.foot{flex-wrap:wrap;gap:6px;margin-top:24px;padding:20px 0;font-size:12px}}
@media(max-width:365px){.bar nav a{font-size:12px}.card{padding-inline:12px}}
@media(max-width:400px){nav a{gap:4px;padding-inline:6px}}
`;
