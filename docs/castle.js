// The castle: seven towers, one per quest. A window lights for each thing finished.
const TOWERS = [
  { x: 382, w: 46, top: 480, roof: 68, bend: -7, base: 600, wins: [[-10, 494], [10, 494], [-10, 519], [10, 519], [0, 546, 11, 21]] },
  { x: 441, w: 30, top: 436, roof: 74, bend: 4, base: 598, wins: [[0, 452], [0, 478], [0, 504], [0, 530]] },
  { x: 493, w: 42, top: 466, base: 590, wins: [[-9, 484], [9, 484], [-9, 510], [9, 510], [0, 538]] },
  { x: 641, w: 42, top: 390, roof: 96, bend: -6, base: 580, wins: [[-9, 408], [9, 408], [-9, 436], [9, 436], [-9, 464], [9, 464]] },
  { x: 697, w: 32, top: 436, roof: 62, bend: 5, base: 566, wins: [[-7, 451], [7, 451], [-7, 475], [7, 475], [0, 501]] },
  { x: 750, w: 44, top: 408, base: 556, wins: [[-10, 427], [10, 427], [-10, 454], [10, 454], [0, 482]] },
  { x: 811, w: 56, top: 312, roof: 128, bend: 9, base: 548, wins: [[-13, 332], [13, 332], [-13, 362], [13, 362], [-13, 392], [13, 392], [0, 424, 13, 26]] },
];
const WINDOWS = TOWERS.reduce((n, t) => n + t.wins.length, 0);

const arch = (x, y, w, h) =>
  `M${x - w / 2} ${y + h}V${y + h * .42}Q${x - w / 2} ${y + h * .14} ${x} ${y}Q${x + w / 2} ${y + h * .14} ${x + w / 2} ${y + h * .42}V${y + h}Z`;
const merlons = (x1, x2, y) => {
  let d = '';
  const n = Math.max(2, Math.round((x2 - x1) / 10)), step = (x2 - x1) / (n - .4);
  for (let i = 0; i < n; i++) d += `M${(x1 + i * step).toFixed(1)} ${y + 1}v-8h${(step * .6).toFixed(1)}v8z`;
  return d;
};
const roof = (x, w, y, h, bend) => {
  const l = x - w / 2 - 7, r = x + w / 2 + 7, tip = x + bend;
  return `M${l} ${y + 4}Q${x - 4} ${y - h * .3} ${tip} ${y - h}Q${x + 5} ${y - h * .3} ${r} ${y + 4}Q${x} ${y + 9} ${l} ${y + 4}Z`;
};
const pine = (x, y, s) => `M${x} ${y - 34 * s}l${6 * s} ${12 * s}h${-3 * s}l${6 * s} ${11 * s}h${-3 * s}l${7 * s} ${13 * s}h${-26 * s}l${7 * s} ${-13 * s}h${-3 * s}l${6 * s} ${-11 * s}h${-3 * s}z`;

export function castle(lit, { id = 'c', map = false, tall = false, wide = false } = {}) {
  const u = n => `url(#${id}-${n})`;
  const glass = (x, y, w = 7, h = 14, on) => on
    ? `<circle cx="${x}" cy="${y + h / 2}" r="${h * 1.25}" fill="${u('halo')}"/><path d="${arch(x, y, w, h)}" fill="#ffe09a"/>`
    : `<path d="${arch(x, y, w, h)}" fill="#0f0308" stroke="#6b2436" stroke-width=".8"/>`;

  const back = [[414, 24, 470, 62], [560, 20, 452, 70], [606, 26, 430, 58], [668, 22, 400, 78], [724, 20, 398, 66], [778, 24, 372, 80]]
    .map(([x, w, t, h]) => `<path d="M${x - w / 2} 600V${t}h${w}V600Z"/><path d="${roof(x, w - 4, t, h, 2)}"/>`).join('');

  const towers = TOWERS.map((t, i) => {
    const l = t.x - t.w / 2;
    let s = `<path d="M${l - 3} ${t.base}L${l} ${t.base - 40}V${t.top}h${t.w}V${t.base - 40}l3 40Z" fill="${u('wall')}"/>`;
    s += `<path d="M${l - 2} ${t.top + 8}h${t.w + 4}M${l} ${t.base - 44}h${t.w}" stroke="#7c2f42" stroke-width="1.4" opacity=".7"/>`;
    s += t.roof
      ? `<path d="${roof(t.x, t.w, t.top, t.roof, t.bend)}" fill="${u('roof')}"/><path d="M${t.x + t.bend} ${t.top - t.roof + 3}v-13" stroke="#c9963c" stroke-width="1.6"/><path d="M${t.x + t.bend} ${t.top - t.roof - 10}l15 4.500-15 4.500z" fill="#c9963c"/>`
      : `<path d="M${l - 4} ${t.top + 6}v-8h${t.w + 8}v8z" fill="${u('wall')}"/><path d="${merlons(l - 4, l + t.w + 4, t.top - 2)}" fill="${u('wall')}"/>`;
    return s + t.wins.map(([dx, y, w, h], k) => glass(t.x + dx, y, w, h, k < (lit[i] || 0))).join('');
  }).join('');

  const wall = (x1, x2, y) => `<path d="M${x1} 610V${y}H${x2}V610Z" fill="${u('wall')}"/><path d="${merlons(x1, x2, y)}" fill="#260912"/>`;
  const hall = `<path d="M514 600V508H624V600Z" fill="${u('wall')}"/><path d="M506 512L530 456H606L630 512Z" fill="${u('roof')}"/>
    <path d="M568 456V430" stroke="#2a0a15" stroke-width="7"/><path d="${roof(568, 6, 434, 34, 0)}" fill="#3b0e1d"/>
    ${[527, 547.5, 568, 588.5, 609].map(x => glass(x, 524, 9, 36, true)).join('')}`;

  let stars = '', seed = 7;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 190; i++) {
    const x = rnd() * 1200, y = rnd() ** .8 * 720 - 310, r = rnd();
    stars += r > .9
      ? `<path d="M${x} ${y - 5}l1.200 3.800 3.800 1.200-3.800 1.200-1.200 3.800-1.200-3.800-3.800-1.200 3.800-1.200z"/>`
      : `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(.5 + r).toFixed(2)}" opacity="${(.3 + r * .7).toFixed(2)}"/>`;
  }
  for (let i = 0; (wide || tall) && i < 60; i++) stars += `<circle cx="${(-rnd() * 440).toFixed(1)}" cy="${(rnd() * 380).toFixed(1)}" r="${(.5 + rnd()).toFixed(2)}" opacity="${(.3 + rnd() * .7).toFixed(2)}"/>`;
  let viaduct = 'M-500 562H362V640H-500Z';
  for (let x = -510; x < 350; x += 44) viaduct += arch(x, 574, 32, 80);

  const on = TOWERS.reduce((n, t, i) => n + Math.min(lit[i] || 0, t.wins.length), 0);
  const label = `Castle at night with seven towers. ${on} of ${WINDOWS} windows lit.`;
  return `<svg viewBox="${map ? '330 164 544 452' : tall ? '-420 -300 1620 940' : wide ? '-420 0 1620 640' : '0 0 1200 640'}" preserveAspectRatio="xMidYMax slice" role="img" aria-label="${label}">
  <defs>
    <linearGradient id="${id}-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16040b"/><stop offset=".38" stop-color="#3d0b1b"/><stop offset=".7" stop-color="#7d2135"/><stop offset=".9" stop-color="#b4573f"/><stop offset="1" stop-color="#c9793f"/></linearGradient>
    <linearGradient id="${id}-wall"><stop offset="0" stop-color="#4b1627"/><stop offset=".35" stop-color="#2d0b17"/><stop offset="1" stop-color="#19050c"/></linearGradient>
    <linearGradient id="${id}-roof"><stop offset="0" stop-color="#8a2a41"/><stop offset=".45" stop-color="#4f1427"/><stop offset="1" stop-color="#260912"/></linearGradient>
    <linearGradient id="${id}-crag" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a0a15"/><stop offset="1" stop-color="#1b060e"/></linearGradient>
    <radialGradient id="${id}-halo"><stop offset="0" stop-color="#ffcf6b" stop-opacity=".75"/><stop offset="1" stop-color="#ff9d3b" stop-opacity="0"/></radialGradient>
    <radialGradient id="${id}-moonlight"><stop offset="0" stop-color="#ffe7b0" stop-opacity=".5"/><stop offset="1" stop-color="#ffb36b" stop-opacity="0"/></radialGradient>
  </defs>
  <path d="M-500-300H1200V2H-500Z" fill="#16040b"/><rect x="-500" width="1700" height="640" fill="${u('sky')}"/>
  <g fill="#ffe9bd">${stars}</g>
  <circle cx="474" cy="306" r="130" fill="${u('moonlight')}"/><circle cx="474" cy="306" r="43" fill="#fdebc0"/>
  <g fill="#ecd09a" opacity=".7"><circle cx="460" cy="296" r="8"/><circle cx="486" cy="318" r="11"/><circle cx="482" cy="286" r="5"/><circle cx="462" cy="324" r="4"/></g>
  <path d="M-500 640V470L-424 404-338 482-236 392-150 468-66 416 0 496 70 446 128 490 214 402 286 474 350 430 430 520 560 470 700 520 860 452 930 500 1010 392 1086 462 1150 380 1200 420V640H0Z" fill="#8a3040" opacity=".55"/>
  <path d="M-500 640V548L-404 482-300 558-196 494-88 562 0 540 110 508 190 556 280 500 380 570 900 560 1000 486 1090 548 1200 470V640H0Z" fill="#571527"/>
  <path d="${viaduct}" fill="#2a0a15" fill-rule="evenodd"/>
  <g fill="#6a1c30">${back}</g>
  ${wall(400, 474, 552)}${wall(620, 700, 530)}${wall(700, 800, 520)}
  ${hall}${towers}
  <path d="M250 640L300 612 340 602 362 590 392 598 430 590 470 596 512 582 548 590 600 576 640 582 690 560 736 566 780 546 846 548 866 572 890 580 912 606 960 622 1000 640Z" fill="${u('crag')}"/>
  <path d="M-500 640V616Q-250 640 0 622 160 596 300 626T620 622 900 624 1200 606V640Z" fill="#1b060e"/>
  <path d="${[[262, 634, 1.3], [292, 630, .9], [318, 626, 1.2], [344, 624, .8], [872, 612, .9], [894, 622, 1.3], [922, 630, 1], [950, 634, 1.4], [1010, 634, 1.1], [1060, 632, 1.6], [1130, 630, 1.2], [90, 632, 1.500], [150, 634, 1.1], [30, 632, 1.2], [-40, 634, 1.5], [-120, 632, 1], [-150, 636, 1.4], [-262, 634, 1.2], [-330, 634, 1.6], [-398, 632, 1.1]].map(p => pine(...p)).join('')}" fill="#14040a"/>
  ${map ? TOWERS.map((t, i) => `<g transform="translate(${t.x} ${t.base + (i > 2 ? 14 : 2)})"><circle r="13" fill="#e2b04a"/><text y="6" text-anchor="middle" font-size="18" font-weight="800" fill="#2e0d15" font-family="Alegreya,serif" style="font-variant-numeric:lining-nums">${i + 1}</text></g>`).join('') : ''}
</svg>`;
}
