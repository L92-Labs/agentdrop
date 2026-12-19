export const workspaceStyles = `
:root{--ink:#191920;--paper:#f8f7ef;--cream:#fffef9;--lemon:#c3f655;--moss:#375b23;--quiet:#636460;--stroke:#deded4;--ease:cubic-bezier(.23,.84,.24,1);--display:Bricolage,system-ui,sans-serif;--mono:ui-monospace,'Courier New',monospace}
*{box-sizing:border-box}
body{margin:0;background:var(--paper);color:var(--ink);font:550 15px/1.5 Manrope,system-ui,sans-serif;font-variant-numeric:tabular-nums}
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
header{border-bottom:1px solid #19192024}
.bar,.row,nav,.brand,.identity,.actions,.avatar,.save,.user,.figure,.tool{display:flex;align-items:center}
.bar,.row{justify-content:space-between;gap:16px}
.bar{min-height:92px;display:grid;grid-template-columns:1fr auto 1fr}
.brand{font-size:32px;font-weight:800;gap:9px;letter-spacing:-.065em}
.brand svg{width:43px}
nav{padding:4px;border-radius:50px;background:#eaeae1;box-shadow:inset 0 0 0 1px #1919200a;gap:3px}
nav a{min-height:39px;font-size:14px;padding:0 18px;color:#585953}
nav a[aria-current]{color:var(--cream);background:var(--ink);box-shadow:0 3px 7px #1919201a}
nav a[aria-current] svg{color:var(--lemon)}
.identity{gap:12px;justify-self:end;font-size:14px;font-weight:720}
.identity small{font-size:12px}
.avatar{width:38px;height:38px;border-radius:50%;justify-content:center;background:var(--lemon);border:1px solid #1919201f;font-size:14px;font-weight:800;flex:none}
.intro{margin:44px auto 36px;gap:16px;display:flex;align-items:center;justify-content:space-between}
.intro p{margin-top:8px;font-size:16px}
.intro strong{color:var(--ink);font-weight:730}
.actions{gap:10px}
.save{border:1px solid var(--ink);background:var(--lemon);font-weight:800;box-shadow:0 3px 0 var(--ink),inset 0 1px 0 #ffffff70;min-height:48px;padding:0 23px;gap:11px;white-space:nowrap}
.save:hover{background:#d2ff75;transform:translateY(-2px);box-shadow:0 5px 0 var(--ink)}
.save:active{transform:translateY(2px);box-shadow:0 1px 0 var(--ink)}
.save svg{stroke-width:2}
.layout{display:grid;grid-template-columns:minmax(0,1fr) 33%;gap:28px;align-items:start}
.frame{padding:5px;background:#eae9df;border-radius:29px;box-shadow:inset 0 0 0 1px #19192010,0 6px 16px #2d302506}
.card{border-radius:24px;background:var(--cream);box-shadow:inset 0 1px #fff,0 0 0 1px #19192013,0 1px 4px #1919200a;padding:29px 32px 30px;min-width:0}
.frame+.frame{margin-top:22px}
.card>p,.card>.row p{margin-top:7px;font-size:14px}
#vis{width:100%;border-collapse:collapse;margin-top:17px;text-align:center}
#vis th,#vis td{padding:0}
#vis td{height:74px;border-top:1px solid var(--stroke)}
#vis th:first-child,#vis td:first-child{text-align:left}
#vis th:not(:first-child){width:95px}
#vis th{font:650 11px/34px var(--mono);letter-spacing:.105em;color:var(--quiet);text-transform:uppercase}
.mode{display:flex;align-items:center;gap:15px}
.mode strong{display:block;font-size:16px;font-weight:760;margin-bottom:2px;letter-spacing:-.02em}
.mode i{display:grid;place-items:center;border-radius:14px;width:44px;height:44px;background:#f0f0e7;flex:none}
.mode i svg{width:22px;height:22px}
#vis tr:has(input[type=radio]:checked) i{background:#d9fa92}
.toggle,.radio{display:inline-grid;place-items:center;min-width:48px;min-height:48px;cursor:pointer;vertical-align:middle}
.toggle input,.radio input{margin:0;appearance:none;display:block;position:relative}
.toggle input{width:43px;height:25px;background:#dadbd1;box-shadow:inset 0 0 0 1px #16161a33;border-radius:24px;transition:background-color .26s var(--ease)}
.toggle input:before{position:absolute;content:"";border-radius:50%;inset:4px auto auto 4px;background:var(--ink);width:17px;height:17px;transition:transform .25s var(--ease)}
.toggle input:checked{background:var(--ink)}
.toggle input:checked:before{transform:translateX(18px);background:var(--lemon)}
.radio input{width:21px;height:21px;border-radius:50%;box-shadow:inset 0 0 0 1.5px #80817c}
.radio input:checked{box-shadow:inset 0 0 0 1.5px var(--ink);background:var(--lemon)}
.radio input:before{content:"";position:absolute;inset:5px;border-radius:50%;background:var(--ink);transform:scale(0);transition:transform .23s var(--ease)}
.radio input:checked:before{transform:scale(1)}
.toggle input:disabled,.radio input:disabled{opacity:.35;cursor:not-allowed}
#vis tr:has(input[type=checkbox]:not(:checked)) .mode{color:var(--quiet)}
#visibility .card{padding-bottom:16px}
.fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px 22px;margin-top:23px}
.thirds{grid-template-columns:repeat(3,minmax(0,1fr))}
.fields label{font-size:14px;font-weight:720}
.input,select{width:100%;min-height:46px;display:flex;align-items:center;gap:4px;background:#f6f6ef;box-shadow:inset 0 0 0 1px #d6d7cb,inset 0 2px 3px #19192005;border-radius:13px;padding:0 14px}
.input{margin-top:8px}
.input:focus-within{outline:2px solid var(--moss);outline-offset:2px}
.input input{background:none;padding:0;border:0;font-size:16px;min-width:0;width:100%;outline:0;min-height:44px}
.input em{font:600 13px var(--mono);color:var(--quiet);white-space:nowrap}
.fields+small{margin-top:19px}
#settings .bottom{margin-top:28px}
.bottom button:first-child{color:var(--quiet);font-size:14px}
aside{position:sticky;top:22px}
.snapshot{background:var(--ink);color:var(--cream);border-radius:24px;overflow:hidden}
.art{display:block;width:100%;height:auto}
.figure{justify-content:space-between;margin:15px 0 14px;align-items:baseline;gap:9px;flex-wrap:wrap}
.amount{font-size:clamp(32px,3.1vw,48px);letter-spacing:-.055em}
.figure span{color:#cbcbc3;font-size:14px}
.storage{padding:20px 27px 26px}
.storage h2{font-size:19px;letter-spacing:-.02em;color:#e6e6d9;font-weight:600}
#meter{height:19px;border-radius:3px;mask-image:repeating-linear-gradient(90deg,#000 0 6px,transparent 6px 9px)}
.storage .row{font:550 12px var(--mono);margin-top:14px;color:#e2e2db}
.storage .row span:first-child{color:var(--lemon)}
.storedLink{display:flex;gap:12px;justify-content:space-between;padding:0 2px;min-height:52px;border-top:1px solid #ffffff29;border-radius:0;width:100%;margin-top:22px;margin-bottom:-12px;font-size:14px}
.storedLink:focus-visible{outline-color:var(--lemon)}
.storedLink i{display:grid;place-items:center;background:#ffffff17;border-radius:50%;width:30px;height:30px;color:var(--lemon);transition:transform .2s var(--ease)}
.storedLink:hover i{transform:translateX(3px)}
.storedLink:hover{background:none}
.foot{padding:34px 0 24px;margin-top:42px;color:var(--quiet);font-size:13px;border-top:1px solid var(--stroke)}
.foot svg{margin-right:6px}
.foot b{font-family:var(--display)}


.tool{gap:14px;margin-bottom:20px;flex-wrap:wrap}
.tool .input{margin:0;max-width:440px;flex:1;gap:10px;background:var(--cream)}
select{font-weight:650;appearance:auto;width:auto;background:var(--cream)}
.count{margin-left:auto;color:var(--quiet);font-size:14px}
.person{display:grid;grid-template-columns:2fr 1.25fr 1.4fr auto;align-items:center;gap:21px;padding:21px 4px;border-top:1px solid var(--stroke)}
.person:first-child{border:0;padding-top:0}
.person:last-child{padding-bottom:0}
.user{gap:14px;overflow-wrap:anywhere;min-width:0}
.user strong{font-size:16px;letter-spacing:-.02em;font-weight:750}
.person .avatar{width:43px;height:43px}
.person:nth-child(even) .avatar{background:#d3e5db}
.person:nth-child(3n) .avatar{background:#ffe6ac}
.outline{box-shadow:inset 0 0 0 1px #19192045;font-size:14px}
.outline:hover{background:#e8f8bf;box-shadow:inset 0 0 0 1px var(--moss)}
.empty{padding:26px 0;text-align:center}
#toast{position:fixed;bottom:28px;left:50%;background:var(--ink);color:var(--cream);border-radius:21px;padding:14px 22px;box-shadow:0 8px 24px #25252524;opacity:0;transform:translate(-50%,10px);pointer-events:none;transition:opacity .2s var(--ease),transform .3s var(--ease);max-width:90%;width:max-content}
#toast.show{transform:translate(-50%,0);opacity:1}
@media(max-width:1040px){
.wrap{width:94%}.layout{grid-template-columns:minmax(0,1fr) 34%;gap:18px}.card{padding:24px 22px}.storage{padding:15px 22px 22px}
#vis th:not(:first-child){width:74px}.mode{gap:10px}.mode small{max-width:240px}
.thirds{grid-template-columns:repeat(2,minmax(0,1fr))}.person{grid-template-columns:1.7fr 1fr 1fr auto;gap:14px}
}
@media(max-width:845px){
.layout{display:flex;flex-direction:column-reverse;gap:19px}.layout>*{width:100%}aside{position:static}.snapshot{display:flex;align-items:center}.art{width:38%;max-height:218px}.storage{flex:1;padding:18px 24px}.figure{margin:7px 0 10px}.storedLink{margin-top:15px}.card{padding:26px}.wrap{width:92%}.identity>div:last-child{display:none}.bar{grid-template-columns:auto auto auto}
nav a{padding:0 12px}.person{grid-template-columns:minmax(0,1.65fr) 1fr auto}.person .optional{display:none}
}
@media(max-width:680px){
.wrap{width:calc(100% - 32px)}.bar{grid-template-columns:1fr auto;padding:18px 0 13px;gap:16px}.brand{font-size:27px}.brand svg{width:38px}
nav{grid-column:1/-1;grid-row:2;justify-content:space-between;gap:0}nav a{flex:auto;font-size:13px;padding:0 8px;gap:6px;min-height:40px}nav .icon{width:16px}
.identity>div:last-child{display:block;font-size:12px}.identity small{font-size:11px}.avatar{width:34px;height:34px;font-size:12px}.identity{gap:8px}
.intro{margin:24px 0 20px;display:grid;grid-template-columns:1fr auto;gap:9px}.intro>div:first-child{display:contents}.intro p{grid-row:2;grid-column:1/-1;font-size:14px;margin:0}
h1{font-size:clamp(39px,11.5vw,54px);gap:3px} .intro h1 svg{flex-shrink:0}.save{font-size:13px;min-height:40px;padding:0 15px;gap:6px}.save svg{width:16px}
.card{padding:20px 15px}.frame{padding:4px;border-radius:23px}.frame+.frame{margin-top:16px}.card,.snapshot{border-radius:19px}h2{font-size:24px}
.card>p{font-size:13px}.snapshot .art{width:40%;height:auto}.storage{padding:15px 14px 15px 5px}
.storage h2{font-size:15px}.figure{margin:6px 0 9px;gap:5px}.amount{font-size:26px}.figure span{font-size:11px}
#meter{height:12px}.storage .row{font-size:10px;margin-top:9px;gap:4px}.storedLink{display:none}
#vis{margin-top:12px}#vis th:not(:first-child){width:63px}#vis th{font-size:10px;letter-spacing:.06em}#vis td{height:78px}
.mode{gap:8px}.mode i{width:32px;height:32px;border-radius:10px}.mode i svg{width:18px}.mode strong{font-size:14px}.mode small{font-size:11px;line-height:1.4}
#visibility .card{padding-bottom:8px}.fields,.thirds{grid-template-columns:1fr;gap:15px;margin-top:17px}.fields label{font-size:14px}
.fields .input{margin-top:6px}.bottom button:first-child{padding:0;font-size:12px}.bottom{gap:6px}
.foot{flex-wrap:wrap;gap:6px;margin-top:24px;padding:20px 0;font-size:12px}.tool .input{min-width:100%} .tool .input input{min-width:0}.tool select{font-size:14px}
.person{grid-template-columns:minmax(0,1fr) auto;gap:15px 12px}.person>.user{grid-column:1/-1}.person .optional{display:block;grid-column:1/-1;font-size:13px}.person button{grid-column:2;grid-row:2}.user strong{font-size:15px}.user{gap:10px}
}
@media(max-width:365px){
.mode i,.identity>div:last-child,.intro .save svg{display:none}.storage .row span:last-child{display:none}.intro .save{padding:0 12px;font-size:12px}.bar nav a{font-size:12px}.card{padding-inline:12px}.snapshot .art{width:36%}.bottom{flex-wrap:wrap}
}
@media(prefers-reduced-motion:reduce){*,*:before,*:after{transition:none!important;animation:none!important}}
@media(forced-colors:active){.toggle input,.radio input{appearance:auto}input:before{display:none}}

/* Shared controls */
a{color:inherit;text-underline-offset:3px}
.brand,.storedLink,nav a,.btn{text-decoration:none}
nav a,.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;font-weight:750;border-radius:50px}
nav a:not([aria-current]):hover{background:#1919200c}
.identity,.identity>div{min-width:0}
.identity span{display:block;overflow:hidden;text-overflow:ellipsis;max-width:190px;white-space:nowrap}
.intro p{overflow-wrap:anywhere}
.intro>div{min-width:0}
button:disabled,input:disabled{opacity:.48;cursor:not-allowed}
.fields label{min-width:0}
.fields small{font-size:12px;margin-top:5px}
.notice,#policyNote:not(:empty){padding:12px 16px;background:#e5f5c6;color:var(--moss);border-radius:12px;margin-bottom:18px}
#policyNote:empty{display:none}
progress{display:block;width:100%;border:0;appearance:none;height:4px;border-radius:4px;overflow:hidden;background:#e4e3d9;color:var(--ink)}
progress::-webkit-progress-bar{background:#e4e3d9}
progress::-webkit-progress-value{background:currentColor}
progress::-moz-progress-bar{background:currentColor}
#meter{background:#44444d;color:var(--lemon)}
#meter::-webkit-progress-bar{background:#44444d}
dialog{background:var(--cream);border:none;border-radius:26px;box-shadow:0 12px 50px #18181f28;padding:30px;width:min(470px,94vw);color:var(--ink)}
dialog::backdrop{background:#13171970;backdrop-filter:blur(4px)}
dialog p{margin-top:12px;font-size:14px;overflow-wrap:anywhere}
dialog .actions{margin-top:26px;justify-content:flex-end}
dialog .fields{grid-template-columns:1fr;gap:12px}
.pages{background:transparent;display:flex;align-items:center;justify-content:center;gap:18px;box-shadow:none;margin-top:24px;font-size:14px}
.pages:empty{display:none}
.btn{padding:0 17px;min-height:42px;line-height:1.2;font-size:14px;text-transform:capitalize;border:1px solid #19192035}
.btn:hover{border-color:var(--ink)}
.btn-primary{background:var(--ink);color:var(--cream);border-color:var(--ink)}
.btn-primary:hover{background:#34343c}
.btn-danger{color:#963621;border-color:#c98474}
.btn-danger:hover{background:#ffe0d7}
.btn-block{width:100%}

/* Gallery */
.stat-row{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border:1px solid var(--stroke);border-radius:20px;margin-bottom:30px;background:var(--cream)}
.stat-row>div{padding:18px 22px}
.stat-row>div+div{border-left:1px solid var(--stroke)}
.stat-value{font:760 30px/1.1 var(--display);letter-spacing:-.03em}
.stat-label{font-size:14px;color:var(--quiet);margin-top:5px}
.artifact-filters .input{max-width:none}
.artifact-summary{display:flex;gap:1rem;font-size:14px;color:var(--quiet);margin-bottom:16px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,310px),1fr));gap:20px;align-items:start}
.artifact-card{display:flex;flex-direction:column;background:var(--cream);border:1px solid var(--stroke);border-radius:21px;overflow:hidden;min-width:0;transition:border-color .2s}
.artifact-card:hover{border-color:#aaa99e}
.artifact-thumb{position:relative;aspect-ratio:16/10;display:grid;place-items:center;overflow:hidden;border-bottom:1px solid var(--stroke);background:#e6e7db}
.artifact-thumb img{position:absolute;width:100%;height:100%;object-fit:contain}
.ext{position:absolute;left:12px;bottom:10px;font:700 12px/1 var(--mono);padding:5px 8px;border-radius:7px;background:var(--cream);color:var(--ink);border:1px solid var(--stroke);text-transform:uppercase}
.card-body{padding:18px 16px;min-width:0}
.artifact-name,.card-file{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.artifact-name{font-size:16px;font-weight:800;letter-spacing:-.02em}
.card-file{font:500 12px/1.5 var(--mono);color:var(--quiet);margin-top:3px}
.artifact-meta{display:flex;align-items:center;flex-wrap:wrap;gap:7px;margin:15px 0}
.badge,.artifact-size{display:inline-flex;border-radius:20px;font-size:12px;font-weight:700;background:#efefe7;padding:4px 10px;text-transform:capitalize}
.badge-private{background:#e6defd;color:#443589}
.badge-public{background:#dff6af;color:#29461f}
.artifact-expiry{font-size:13px;color:var(--quiet)}
.artifact-expiry span{display:block;margin-bottom:6px}
.artifact-expiry span:first-letter{ text-transform:uppercase }
.soon,.soon progress{color:#a52f1b}
.artifact-actions{display:flex;gap:7px;padding:0 16px 16px}
.artifact-actions .btn{flex:auto;padding:0 10px}
.chev{border:solid currentColor;border-width:0 1.5px 1.5px 0;width:7px;height:7px;transform:rotate(45deg);margin-top:-3px}
[aria-expanded=true] .chev{transform:rotate(225deg);margin-top:4px}
.manage-panel{border-top:1px solid var(--stroke);padding:14px 16px 16px;display:grid;gap:14px;background:#f1f0e7}
.manage-group{display:grid;gap:8px}
.manage-label{font:650 12px var(--mono);text-transform:uppercase;letter-spacing:.06em;color:var(--quiet)}
.manage-row{display:flex;flex-wrap:wrap;gap:6px}
.manage-row .btn{flex:1;padding:0 6px}
#devices{margin-top:40px}
.device-row{display:flex;align-items:center;gap:16px;padding:16px 0;border-bottom:1px solid var(--stroke)}
.device-row:last-child{border-bottom:0}
.device-name{flex:1;min-width:0;overflow-wrap:anywhere}
.device-id{display:block;font-size:12px;color:var(--quiet)}
.av{background:var(--ink);color:var(--lemon);fill:currentColor;width:100%;height:100%}
.pattern{position:absolute;inset:0;background:radial-gradient(circle at 78% 30%,var(--lemon) 0 17%,transparent 17.5%),radial-gradient(circle at 30% 120%,#694de8 0 40%,transparent 40.5%),linear-gradient(135deg,var(--ink) 55%,#694de8 55% 56%,var(--ink) 56%)}
.t-doc{position:absolute;left:18%;right:18%;top:16%;bottom:-6%;background:var(--cream);border-radius:8px 8px 0 0;box-shadow:0 8px 24px -10px rgba(0,0,0,.25);padding:14% 10% 0;display:grid;align-content:start;gap:7px}
.t-doc i{display:block;height:5px;border-radius:3px;background:var(--stroke)}
.t-doc i.h{height:9px;width:60%;background:var(--ink)}
.t-doc i.s{width:72%}
.t-web{position:absolute;inset:14% 9% -4%;background:var(--cream);border-radius:9px 9px 0 0;box-shadow:0 8px 24px -10px rgba(0,0,0,.25);overflow:hidden}
.t-web .window{height:16px;background:#34343c;display:flex;gap:4px;align-items:center;padding:0 7px}
.t-web .window i{width:5px;height:5px;border-radius:50%;background:var(--stroke)}
.t-web .bd{display:grid;grid-template-columns:1fr 1.2fr;gap:8px;padding:10px}
.t-web .bd i{display:block;height:5px;border-radius:3px;background:var(--stroke);margin-bottom:5px}
.t-web .bd .blk{height:46px;border-radius:6px;background:var(--lemon)}
.t-doc.pdf .h{background:#e1553b}
.t-web .bd .blk{height:90px}
.t-web .bd i:nth-child(odd){width:76%}
@media(max-width:900px){.identity span{max-width:112px}.person{grid-template-columns:minmax(0,1.6fr) 1fr auto}.person .optional{display:none}}
@media(max-width:680px){
  .person{grid-template-columns:minmax(0,1fr) auto}.person .optional{display:block}
  .stat-row>div{padding:15px 10px}.stat-label{font-size:12px}.stat-value{font-size:clamp(17px,4.9vw,23px)}
  .tool{gap:8px}.tool select{flex:auto;min-width:0;padding-inline:8px;font-size:16px}
  .tool button{flex:auto}.tool .input{min-width:100%}
  .artifact-filters select{width:42%}.artifact-filters button{width:100%}
  .device-row>.badge{display:none}
}
@media(max-width:400px){
  .artifact-actions .btn{font-size:13px;padding:0 7px}
  .intro{gap:4px}.intro .save{padding-inline:11px}
  nav a{gap:4px;padding-inline:6px}
  .identity span{max-width:92px}
}
`;
