// The opening: six scenes, about half a minute, skippable. The burning wick is the clock.
import { castle } from './castle.js';
import { crest, seal, bareBoard, loop, cloak } from './art.js';

const QUEST_POINTS = [500, 1000, 1500, 2000, 1500, 1500, 2000];
const SCENES = [
  { ms: 5600, art: `<div class="i-castle"></div><p class="i-name"><span>Thistlewick</span></p><p class="i-sub">Academy of Electronics and Enchantment</p>`,
    say: 'A school for making small computers do impossible-looking things.' },
  { ms: 6000, art: bareBoard,
    say: 'You already have one. It\'s about the size of a postage stamp, and it does exactly what you tell it. Usually that\'s the problem.' },
  { ms: 8500, art: loop,
    say: 'Ask an AI for code. Upload it. Watch it go wrong. Work out why, then ask better. That loop is the whole skill.' },
  { ms: 6200, art: `<div class="i-map"></div><p class="i-count"><b>0</b> points</p>`,
    say: 'Seven quests, one tower each. 10,000 points finishes the semester. Getting it wrong never costs you any.' },
  { ms: 8000, art: cloak,
    say: 'The final: pick up a board you\'ve never touched, plug it in, and make your own idea work. No one helping. Just you and the AI. After that, you can do this with anything.' },
  { ms: 0, art: `<div class="paper i-letter">${crest()}<h2>You're in.</h2><p>Four lessons are open now, on a simulated board that runs real code. The board in your hand comes next.</p><p class="sign-off">Wren Thistlewick<br><small>Seventh year. Has read ahead.</small></p>${seal()}</div>`, say: '' },
];

export function makeIntro(dialog, { onClose }) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  dialog.innerHTML = `<div class="i-top"><div class="wick"><i></i></div><button type="button" class="quiet" data-do="skip">Skip</button></div>
    <div class="i-stage" aria-live="polite">${SCENES.map((s, i) => `<section class="i-scene s${i + 1}"><div class="i-art">${s.art}</div>${s.say ? `<p class="i-say">${s.say}</p>` : ''}</section>`).join('')}</div>
    <div class="i-foot"><button type="button" class="quiet" data-do="back">Back</button><button type="button" class="quiet" data-do="pause">Pause</button><button type="button" class="quiet" data-do="next">Next</button><button type="button" class="gilt" data-do="begin">Begin</button></div>`;
  const $ = s => dialog.querySelector(s), scenes = [...dialog.querySelectorAll('.i-scene')], burn = $('.wick i');
  $('.i-castle').innerHTML = castle([], { id: 'ic', tall: true });
  let at = 0, clock = null, counter = 0;
  $('[data-do=pause]').hidden = still;             // nothing moves on its own, so there is nothing to pause

  function map(n) {
    $('.i-map').innerHTML = castle(QUEST_POINTS.map((_, i) => i < n ? 99 : 0), { id: 'im', map: true });
    $('.i-count b').textContent = QUEST_POINTS.slice(0, n).reduce((a, b) => a + b, 0).toLocaleString('en-US');
  }
  function show(i) {
    at = Math.max(0, Math.min(SCENES.length - 1, i));
    clock?.cancel(); clearInterval(counter);
    scenes.forEach((s, k) => s.classList.toggle('on', k === at));
    dialog.classList.toggle('last', at === SCENES.length - 1);
    $('[data-do=back]').disabled = at === 0;
    $('[data-do=pause]').textContent = 'Pause';
    if (at === 3) {
      let n = still ? 7 : 0; map(n);
      if (!still) counter = setInterval(() => { if (clock?.playState === 'paused') return; map(++n); if (n >= 7) clearInterval(counter); }, 420);
    }
    const from = at / 5 * 100, to = Math.min(100, (at + 1) / 5 * 100);
    burn.style.width = (still ? to : from) + '%';
    clock = null;
    if (SCENES[at].ms && !still) {
      clock = burn.animate([{ width: from + '%' }, { width: to + '%' }], { duration: SCENES[at].ms, fill: 'forwards' });
      clock.onfinish = () => show(at + 1);
    }
  }
  function pause() {
    if (!clock) return;
    const paused = clock.playState === 'paused';
    paused ? clock.play() : clock.pause();
    $('[data-do=pause]').textContent = paused ? 'Pause' : 'Play';
  }
  function close(begin) { clock?.cancel(); clearInterval(counter); if (dialog.open) dialog.close(); onClose(begin); }
  dialog.addEventListener('click', e => {
    const act = e.target.closest('[data-do]')?.dataset.do;
    if (act === 'skip') close(false);
    else if (act === 'begin') close(true);
    else if (act === 'back') show(at - 1);
    else if (act === 'pause') pause();
    else if (act === 'next' || (at < SCENES.length - 1 && !e.target.closest('.i-top,.i-foot'))) show(at + 1);
  });
  dialog.addEventListener('cancel', e => { e.preventDefault(); close(false); });
  dialog.addEventListener('keydown', e => { if (e.key === 'ArrowRight') show(at + 1); if (e.key === 'ArrowLeft') show(at - 1); });
  return { open() { dialog.showModal(); dialog.focus(); show(0); }, show, hold() { clock?.pause(); } };
}
