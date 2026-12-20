export const mark = `<svg aria-hidden="true" viewBox="0 0 36 36"><path fill="currentColor" d="M2 8 18 1 34 8 18 16Z M2 12 18 20 34 12V19L18 27 2 19Z M2 23 18 31 34 23V28L18 36 2 28Z"/></svg>`;

export const stack = `<svg class="art" aria-hidden="true" viewBox="0 0 320 265">
  <defs><linearGradient id="sheet" x2="0" y2="1"><stop stop-color="white"/><stop offset="1" stop-color="#a9d4ff"/></linearGradient></defs>
  <g transform="translate(160 131)">
    ${["#1643ba","#588aff","#acd4ff"].map((color,i) => `<g transform="translate(0 ${66-i*34})">
      <path d="M-116-9 0-65 116-9V4L0 60-116 4Z" fill="#123cbe"/>
      <path d="M0 47 116-9V4L0 60Z" fill="#2758ef"/>
      <path d="M-116-9 0-65 116-9 0 47Z" fill="${color}" stroke="#123cbe" stroke-width="1.5"/>
    </g>`).join("")}
    <path d="M-80-12V-108Q-80-116-72-116H34L72-78V-8L0 28Z" fill="url(#sheet)" stroke="#2758ef" stroke-width="2"/>
    <path d="M34-116V-78H72" fill="#a5cdff" stroke="#2758ef" stroke-width="2"/>
    <path d="M-55-87H6M-55-69H12M-55-51H43" stroke="#2758ef" stroke-width="5" stroke-linecap="round"/>
    <circle cx="68" cy="-44" r="29" fill="#2758ef"/>
    <path d="M68-58V-30M55-43 68-30 81-43" stroke="white" fill="none" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
</svg>`;

const paths = {
logout:'M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5m5-13 5 5-5 5M9 12h11',
settings:'M3 7h6m4 0h8M3 17h10m4 0h4M13 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Zm5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z',
users:'M13 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM2 20a7 6 0 0 1 14 0m0-16a4 4 0 0 1 0 8m2 2q4 1 4 6',
box:'M3 7l9-5 9 5v10l-9 5-9-5ZM3 7l9 5 9-5m-9 5v10m-5-17 10 5v4',
check:'m4 13 5 5L20 6',
lock:'M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2Zm1 0V7a5 5 0 0 1 10 0v3m-5 4v3',
link:'m10 14 4-4m-6 2-3 3a4 4 0 0 0 6 6l4-4q2-2 0-5M16 12l3-3a4 4 0 0 0-6-6L9 7q-2 2 0 5',
globe:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM3 12h18M12 3c-6 5-6 13 0 18 6-5 6-13 0-18Z',
info:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 11v5m0-9v.5',
arrow:'M4 12h16m-6-6 6 6-6 6',
reset:'M4 5v6h6m-6 0a8.5 8.5 0 1 1 1 6',
search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6',
doc:'M5 2h9l5 5v15H5ZM14 2v6h5M9 12h6m-6 4h4'
} as const;
export function icon(name: keyof typeof paths) {
  return `<svg aria-hidden="true" class="icon" viewBox="0 0 24 24"><path d="${paths[name]}"/></svg>`;
}
