// Original artwork, drawn as SVG strings so nothing has to download.

// The house emblem: a thistle whose flower is a flame. Mono version takes currentColor.
const BLOOM = 'M46 72C38 58 42 48 37 37 46 43 49 50 50 54 49 42 55 32 60 18 65 32 71 42 70 54 71 50 74 43 83 37 78 48 82 58 74 72Z';
const BULB = 'M45 71H75C79 82 72 96 60 97 48 96 41 82 45 71Z';
const LEAF = 'M60 113C50 112 44 106 33 109L39 101 29 97 40 95 35 86C48 91 57 100 60 113Z';
export const thistle = `<path d="${BLOOM}${BULB}${LEAF}M60 113C70 112 76 106 87 109L81 101 91 97 80 95 85 86C72 91 63 100 60 113ZM58 97h4v27h-4z"/>`;

// Each copy needs its own gradient ids: browsers will not borrow one from a closed dialog.
let uid = 0;
export const crest = (cls = 'crest', k = ++uid) => `<svg class="${cls}" viewBox="0 -12 220 208" role="img" aria-label="School crest: a thistle with a flame for a flower, over a crossed needle and wand. The motto reads Errorem Lege.">
  <defs>
    <linearGradient id="cr-g${k}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe6a8"/><stop offset=".45" stop-color="#dba43a"/><stop offset="1" stop-color="#94651f"/></linearGradient>
    <linearGradient id="cr-r${k}"><stop offset="0" stop-color="#d9a441"/><stop offset=".5" stop-color="#fff0c4"/><stop offset="1" stop-color="#d9a441"/></linearGradient>
    <path id="cr-t${k}" d="M40 163.500Q110 187 180 163.500"/>
  </defs>
  <path d="M42 14C4 4-2 42 20 58S46 96 24 116" fill="none" stroke="#a3253f" stroke-width="2.600"/><circle cx="23" cy="120" r="5" fill="none" stroke="#dba43a" stroke-width="3"/>
  <path d="M36 8L176 142l6 8-9-5L33 12a4 4 0 0 1 3-4z" fill="#e9dcc0" stroke="#7d5a2a" stroke-width="1.200"/><path d="M39 13l9 8" stroke="#4b1020" stroke-width="2.400" stroke-linecap="round"/>
  <path d="M184 2L52 134" stroke="#3a1a10" stroke-width="7" stroke-linecap="round"/><path d="M184 2L52 134" stroke="#6b3a1e" stroke-width="3" stroke-linecap="round"/>
  <path d="M66 120L42 144" stroke="url(#cr-g${k})" stroke-width="10" stroke-linecap="round"/><path d="M188-9l2.500 7.500L198 1l-7.500 2.500L188 11l-2.500-7.500L178 1l7.500-2.500z" fill="#ffd98a"/>
  <g transform="translate(50 4)">
    <path d="M8 10H112V66C112 101 85 122 60 135 35 122 8 101 8 66Z" fill="#7d1f35" stroke="url(#cr-g${k})" stroke-width="6" stroke-linejoin="round"/>
    <path d="M60 13H109V66C109 99 84 119 60 131Z" fill="#54122a"/>
    <path d="M16 18H104V66C104 95 82 113 60 126 38 113 16 95 16 66Z" fill="none" stroke="#e2b04a" stroke-width="1.100" stroke-dasharray="4 3"/>
    <g transform="translate(0 3)"><path d="${BLOOM}" fill="#e8a93a"/><path d="M53 71C48 61 55 52 60 36 65 52 72 61 67 71Z" fill="#fff2c4"/>
    <path d="${LEAF}M60 113C70 112 76 106 87 109L81 101 91 97 80 95 85 86C72 91 63 100 60 113ZM58.500 96h3v25h-3z" fill="#c8933a"/>
    <path d="${BULB}" fill="#c8933a"/><path d="M48 73L67 95M56 72L72 88M72 73L53 95M64 72L48 88" stroke="#54122a" stroke-width="1.800"/></g>
  </g>
  <path d="M54 150L16 138l10 17-13 13 41 8zM166 150l38-12-10 17 13 13-41 8z" fill="#94651f"/>
  <path d="M38 146Q110 170 182 146V171Q110 195 38 171Z" fill="url(#cr-r${k})" stroke="#5f3c0e" stroke-width="1"/>
  <text font-family="Alegreya,serif" font-weight="800" font-size="16.500" fill="#3a0b17" letter-spacing=".500" text-anchor="middle"><textPath href="#cr-t${k}" startOffset="50%">ERROREM LEGE</textPath></text>
</svg>`;

export const seal = (k = ++uid) => `<svg class="seal" viewBox="0 0 120 120" aria-hidden="true">
  <defs><radialGradient id="wx${k}" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="#c23a56"/><stop offset=".5" stop-color="#8e1c36"/><stop offset="1" stop-color="#560e1f"/></radialGradient></defs>
  <path d="M60 6C73 3 83 12 94 17S113 30 112 43 118 62 113 74 104 95 93 102 74 113 61 114 37 114 27 104 7 89 9 75 1 55 8 42 16 21 28 16 47 9 60 6Z" fill="url(#wx${k})"/>
  <circle cx="60" cy="60" r="38" fill="#7d1730" stroke="#4f0c1b" stroke-width="2.500"/><circle cx="59" cy="59" r="38" fill="none" stroke="#d9627a" stroke-width="1" opacity=".7"/>
  <g transform="translate(22.600 13) scale(.62)" fill="#e08a9a" opacity=".55">${thistle}</g><g transform="translate(24 15) scale(.62)" fill="#3f0915">${thistle}</g>
  <g transform="translate(23.300 14) scale(.62)" fill="#a92a45">${thistle}</g>
</svg>`;

const L = ['D0', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6'], R = ['5V', 'GND', '3V3', 'D10', 'D9', 'D8', 'D7'];
const pin = (x, y, n, anchor, tx) => `<circle cx="${x}" cy="${y}" r="5" fill="#e2b04a"/><circle cx="${x}" cy="${y}" r="2" fill="#0d0508"/><text class="pin" x="${tx}" y="${y + 3.5}" text-anchor="${anchor}">${n}</text>`;
export const xiao = `<rect x="108" y="38" width="104" height="180" rx="12" fill="#0d0a0c" stroke="#7c5a2a" stroke-width="1.200"/>
  <rect x="136" y="20" width="48" height="42" rx="6" fill="#bfc1c0"/><rect x="143" y="24" width="34" height="8" rx="4" fill="#6f7373"/>
  ${L.map((n, i) => pin(112, 78 + i * 21, n, 'end', 102)).join('')}${R.map((n, i) => pin(208, 78 + i * 21, n, 'start', 218)).join('')}
  <rect x="132" y="104" width="56" height="66" rx="4" fill="#cfd1cf"/><text x="160" y="134" class="chip">ESP32</text><text x="160" y="149" class="chip">S3</text>
  <rect x="130" y="72" width="11" height="15" rx="2" fill="#e6e6e2"/><text x="135.500" y="99" class="tiny">R</text>
  <rect x="179" y="72" width="11" height="15" rx="2" fill="#e6e6e2"/><text x="184.500" y="99" class="tiny">B</text>
  <circle class="halo" cx="168" cy="79" r="62" fill="url(#led-halo)"/><rect class="led" x="164" y="75" width="8" height="8" rx="1.500"/>`;
const ledHalo = '<radialGradient id="led-halo"><stop offset="0" stop-color="#fff0b8"/><stop offset=".3" stop-color="#ffc83d" stop-opacity=".55"/><stop offset="1" stop-color="#ffa53d" stop-opacity="0"/></radialGradient>';

const candle = (x, h) => `<g transform="translate(${x} ${288 - h})"><circle class="flame" cy="-14" r="46" fill="url(#led-halo)" opacity=".5"/>
  <path d="M-8 2Q0-2 8 2V${h}H-8Z" fill="url(#tallow)"/><path d="M-8 2q0 14 2.500 14t2-10q3 0 3 6t2 0 2-7 4.500-3V0H-8z" fill="#fdf0cc"/><path d="M0 1v-7" stroke="#2a0a15" stroke-width="1.800"/>
  <g class="flame"><path d="M0-3C-8-9-5-18 0-30 5-18 8-9 0-3Z" fill="#ffb93d"/><path d="M0-5C-3.500-9-2.500-13 0-19 2.500-13 3.500-9 0-5Z" fill="#fff6d8"/></g></g>`;
// The practice bench: a pointed window with candles that follow the board's light.
export const alcove = `<defs>${ledHalo}
    <linearGradient id="tallow"><stop offset="0" stop-color="#f7e3b5"/><stop offset="1" stop-color="#b98f55"/></linearGradient>
    <radialGradient id="warm" cx=".5" cy=".35" r=".7"><stop offset="0" stop-color="#8a4a1f"/><stop offset="1" stop-color="#8a4a1f" stop-opacity="0"/></radialGradient></defs>
  <path d="M66 290V132C66 84 116 46 170 6 224 46 274 84 274 132V290Z" fill="#19050d" stroke="#e2b04a" stroke-width="2.500"/>
  <path class="flame" d="M66 290V132C66 84 116 46 170 6 224 46 274 84 274 132V290Z" fill="url(#warm)"/>
  <path d="M73 290V134C73 91 119 55 170 16 221 55 267 91 267 134V290" fill="none" stroke="#a8792c" stroke-width="1" stroke-dasharray="6 4"/>
  <path d="M170 26l2.500 7.500 7.500 2.500-7.500 2.500-2.500 7.500-2.500-7.500-7.500-2.500 7.500-2.500z" fill="#e2b04a"/>
  <path class="lead" d="M122 122C98 100 83 126 82 176V290C82 300 82 306 82 314" fill="none" stroke="#ff8f6b" stroke-width="4" stroke-linecap="round"/>
  <g transform="translate(10 44)">${xiao}</g>
  <path d="M10 288H330V297H10Z" fill="#6b1a2e"/><path d="M10 288H330" stroke="#e2b04a" stroke-width="2"/><path d="M22 297H318V302H22Z" fill="#3a0c1a"/>
  ${candle(28, 86)}${candle(50, 50)}${candle(292, 62)}${candle(314, 34)}`;

export const bareBoard = `<svg class="bare on" viewBox="58 6 204 224" aria-hidden="true"><defs>${ledHalo.replace('led-halo', 'led-halo2')}</defs>${xiao.replace('#led-halo', '#led-halo2')}</svg>`;

const node = (x, y, real, theme, i) => `<g class="patch" style="--i:${i}"><circle cx="${x}" cy="${y}" r="47" fill="#7d1f35" stroke="#e2b04a" stroke-width="2.500"/><circle cx="${x}" cy="${y}" r="41" fill="none" stroke="#e2b04a" stroke-width="1.200" stroke-dasharray="5 4"/>
  <text x="${x}" y="${y + 2}" class="real">${real}</text><text x="${x}" y="${y + 21}" class="theme">${theme}</text></g>`;
export const loop = `<svg class="loop" viewBox="0 0 340 340" role="img" aria-label="A loop: prompt, upload, test, debug, and back to prompt">
  <defs><mask id="sew" maskUnits="userSpaceOnUse" x="0" y="0" width="340" height="340"><circle class="sew" cx="170" cy="170" r="115" fill="none" stroke="#fff" stroke-width="30" pathLength="100" transform="rotate(-90 170 170)"/></mask></defs>
  <g mask="url(#sew)"><circle cx="170" cy="170" r="115" fill="none" stroke="#e2b04a" stroke-width="4" stroke-dasharray="13 8" stroke-linecap="round"/>
  ${[45, 135, 225, 315].map(a => `<path transform="rotate(${a} 170 170) translate(170 55)" d="M-7-9L8 0-7 9" fill="none" stroke="#ffd98a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}</g>
  <text x="170" y="166" class="again">and</text><text x="170" y="196" class="again">again</text>
  ${node(170, 55, 'Prompt', 'incantation', 0)}${node(285, 170, 'Upload', 'inscribe', 1)}${node(170, 285, 'Test', 'trial', 2)}${node(55, 170, 'Debug', 'counter-curse', 3)}</svg>`;

const LIGHTS = [[66, 268], [84, 276], [104, 283], [122, 287], [234, 268], [216, 276], [196, 283], [178, 287], [92, 214], [104, 178], [86, 240], [116, 142], [208, 214], [196, 178], [214, 240], [184, 142]];
export const cloak = `<svg class="cloak" viewBox="0 0 340 360" aria-hidden="true">
  <defs><linearGradient id="cl" x1="0" x2="1"><stop offset="0" stop-color="#5a1427"/><stop offset=".3" stop-color="#96294a"/><stop offset=".5" stop-color="#6b1a2e"/><stop offset=".72" stop-color="#8a2540"/><stop offset="1" stop-color="#4b1020"/></linearGradient>
  <radialGradient id="cl-h"><stop offset="0" stop-color="#ffdf8f" stop-opacity=".95"/><stop offset=".4" stop-color="#ffb93d" stop-opacity=".4"/><stop offset="1" stop-color="#ff9d3b" stop-opacity="0"/></radialGradient></defs>
  <path d="M150 300V344M108 352Q150 330 192 352" fill="none" stroke="#a8792c" stroke-width="5" stroke-linecap="round"/>
  <rect x="137" y="32" width="26" height="34" rx="7" fill="#ead6a8"/><circle cx="150" cy="26" r="8" fill="#c8933a"/>
  <path d="M150 56C128 56 110 66 99 84 82 114 62 196 42 288 78 306 118 312 150 312S222 306 258 288C238 196 218 114 201 84 190 66 172 56 150 56Z" fill="url(#cl)"/>
  <path d="M150 74C147 156 140 236 129 311Q150 313 171 311C160 236 153 156 150 74Z" fill="#1b060e"/>
  <path d="M112 92C98 150 84 220 74 298M128 84C120 150 110 230 102 306M188 92C202 150 216 220 226 298M172 84C180 150 190 230 198 306" fill="none" stroke="#3a0c1a" stroke-width="2.500" opacity=".55"/>
  <path d="M150 74C147 156 140 236 129 311M150 74C153 156 160 236 171 311" fill="none" stroke="#e2b04a" stroke-width="2.500"/>
  <path d="M45 281C80 299 112 304 128 305M255 281C220 299 188 304 172 305" fill="none" stroke="#e2b04a" stroke-width="2.200" stroke-dasharray="7 4"/>
  <path d="M116 78C108 54 122 36 137 40L150 66 163 40C178 36 192 54 184 78 172 68 160 70 150 80 140 70 128 68 116 78Z" fill="#a3304f" stroke="#e2b04a" stroke-width="2"/>
  <g transform="translate(137 66) scale(.22)" fill="#ffd98a">${thistle}</g>
  <path d="M116 142L104 178 92 214 86 240 66 268M184 142L196 178 208 214 214 240 234 268" fill="none" stroke="#e2b04a" stroke-width="1.100" opacity=".8"/>
  ${LIGHTS.map(([x, y], i) => `<g class="lamp" style="--i:${i}"><circle cx="${x}" cy="${y}" r="15" fill="url(#cl-h)"/><circle cx="${x}" cy="${y}" r="2.800" fill="#fff4cf"/></g>`).join('')}
  <path d="M234 268C262 262 250 236 272 232" fill="none" stroke="#ff8f6b" stroke-width="2.500"/>
  <g transform="translate(296 226) rotate(14)"><rect x="-24" y="-58" width="48" height="116" rx="5" fill="#123c33" stroke="#e2b04a" stroke-width="1.200"/><rect x="-9" y="-66" width="18" height="16" rx="2" fill="#c4c6c5"/>
  <rect x="-13" y="-20" width="26" height="26" rx="2" fill="#0d0a0c"/><text y="0" text-anchor="middle" font-family="Jacquard,serif" font-size="24" fill="#ffd98a">?</text>
  ${Array.from({ length: 9 }, (_, i) => `<circle cx="-19.500" cy="${-44 + i * 11.5}" r="2.500" fill="#e2b04a"/><circle cx="19.500" cy="${-44 + i * 11.5}" r="2.500" fill="#e2b04a"/>`).join('')}</g>
  <path d="M309 160C318 120 300 100 330 70" fill="none" stroke="#94868a" stroke-width="6" stroke-linecap="round"/>
</svg>`;

export const pane = lit => `<svg class="pane${lit ? ' lit' : ''}" viewBox="0 0 18 26" aria-hidden="true"><path d="M2 25V11Q2 5 9 1 16 5 16 11V25Z"/><path class="bar" d="M9 1V25M2 14H16"/></svg>`;
