import { LESSONS, QUESTS } from './lessons.js';
import { makeCheck } from './checks.js';
import { castle } from './castle.js';
import { alcove, crest, seal, pane } from './art.js';
import { makeIntro } from './intro.js';

const $ = id => document.getElementById(id);
const SAVE_SLOT = 'thistlewick-v1';
let state = { done: {}, code: {}, versions: {}, at: 0 };
try { state = { ...state, ...JSON.parse(localStorage.getItem(SAVE_SLOT) || '{}') }; } catch { /* start fresh */ }
const save = () => { try { localStorage.setItem(SAVE_SLOT, JSON.stringify(state)); } catch { /* private mode */ } };

// ---- shared memory needs special headers; sw.js adds them after one reload
let introOpen = false, reloadLater = false;
async function isolate() {
  if (window.crossOriginIsolated || !('serviceWorker' in navigator)) return;
  try {
    await navigator.serviceWorker.register('sw.js');
    await navigator.serviceWorker.ready;
    if (sessionStorage.getItem('reloaded')) return;
    if (introOpen) { reloadLater = true; return; }
    sessionStorage.setItem('reloaded', '1'); location.reload();
    await new Promise(() => {});              // the page is about to go away
  } catch { /* Run explains it */ }
}
const intro = makeIntro($('intro'), {
  onClose(begin) {
    introOpen = false; state.seen = true; save();
    if (reloadLater) { sessionStorage.setItem('reloaded', '1'); location.reload(); return; }
    if (begin) { open(state.at); $('title').focus(); }
  },
});
const playIntro = () => { stop(); introOpen = true; intro.open(); };

$('board').innerHTML = alcove;
$('badge').innerHTML = crest();
$('seal').innerHTML = seal();

let lesson, worker = null, shared = null, check = null, ledOn = false, held = false, changed = 0, timer = 0, passed = false;

function setLed(on) {
  ledOn = on;
  $('board').classList.toggle('on', on);
  $('glow').classList.toggle('on', on);
  $('board').setAttribute('aria-label', `Practice board, light ${on ? 'on' : 'off'}`);
}
function print(text, err) {
  const el = $('out'), stick = el.scrollTop + el.clientHeight > el.scrollHeight - 30;
  if (err) {
    const s = document.createElement('span');
    s.className = 'err'; s.textContent = text;
    el.append(s);
  } else {
    // Keep only the tail, so a program that prints nonstop cannot freeze the page.
    el.textContent = (el.textContent + text).slice(-3000);
  }
  if (stick || err) el.scrollTop = el.scrollHeight;
}
function gutter(bad) {
  const n = $('code').value.split('\n').length;
  $('gutter').innerHTML = Array.from({ length: n }, (_, i) => i + 1 === bad ? `<b>${i + 1}</b>` : i + 1).join('\n');
  $('code').style.height = 'auto';
  $('code').style.height = $('code').scrollHeight + 14 + 'px';
}

function stop() {
  worker?.terminate(); worker = null;
  clearInterval(timer);
  if (ledOn) setLed(false);
  $('run').innerHTML = 'Run <span>(cast)</span>';
  $('run').classList.remove('stop');
}
function run() {
  if (worker) { stop(); print('Stopped.\n'); return; }
  $('out').textContent = '';
  gutter();
  if (!window.crossOriginIsolated) {
    print('This browser won\'t let the practice board run. Reload once. If it still fails, open this link in Chrome or Safari itself, not inside another app.\n', true);
    return;
  }
  // Phone keyboards like to insert curly quotes, which are not valid code.
  const code = $('code').value.replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\u00a0/g, ' ');
  if (code !== $('code').value) $('code').value = code;
  remember(code);
  shared = new SharedArrayBuffer(4 * 50);
  setHeld(false);
  check = makeCheck(lesson.check); passed = false;
  $('run').textContent = 'Stop'; $('run').classList.add('stop');
  print('Starting...\n');
  // On a phone, bring the light and foil into view under the Stop button.
  if (matchMedia('(max-width: 55.99rem)').matches) $('run').scrollIntoView({ block: 'start' });
  worker = new Worker('worker.js', { type: 'module' });
  worker.onerror = () => { print('The practice board failed to load. Check your connection and run it again.\n', true); stop(); };
  worker.onmessage = ({ data }) => {
    if (data.type === 'started') $('out').textContent = '';
    if (data.type === 'out') print(data.text);
    if (data.type === 'led') { setLed(data.on); if (check.led(data.on, data.t)) pass(); }
    if (data.type === 'ended') { print('Program finished.\n'); stop(); }
    if (data.type === 'error') {
      print(data.text.trim() + '\n', true);
      const line = [...data.text.matchAll(/"main\.py", line (\d+)/g)].at(-1);
      stop();
      if (line) gutter(+line[1]);
    }
  };
  worker.postMessage({ code, shared });
  timer = setInterval(() => {
    if (check.tick({ held, heldFor: performance.now() - changed, on: ledOn })) pass();
  }, 50);
}
function setHeld(v) {
  held = v; changed = performance.now();
  $('foil').classList.toggle('held', v);
  if (shared) Atomics.store(new Int32Array(shared), 1, v ? 1 : 0);
}

function total() { return LESSONS.reduce((n, l) => n + (state.done[l.id] ? l.points : 0), 0); }
function pass() {
  if (passed) return;
  passed = true;
  const first = !state.done[lesson.id];
  state.done[lesson.id] = true; save();
  const last = lesson === LESSONS.at(-1);
  $('winPts').textContent = first ? `+${lesson.points} points, ${total()} in all.` : 'Still works.';
  $('winText').textContent = lesson.win;
  $('next').textContent = last ? 'See the semester' : `Next: ${LESSONS[LESSONS.indexOf(lesson) + 1].title}`;
  $('win').hidden = false;
  progress();
}
function progress() {
  $('points').textContent = total().toLocaleString('en-US');
  $('steps').replaceChildren(...LESSONS.map((l, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.innerHTML = pane(state.done[l.id]) + '<span></span>'; b.lastChild.textContent = l.title;
    if (state.done[l.id]) { b.className = 'done'; b.setAttribute('aria-label', `${l.title}, done`); }
    if (l === lesson) b.setAttribute('aria-current', 'step');
    b.onclick = () => open(i);
    return b;
  }));
  const lit = [LESSONS.filter(l => state.done[l.id]).length];
  $('scene').innerHTML = castle(lit, { id: 'hall', wide: true });
  $('map').innerHTML = castle(lit, { id: 'map', map: true });
  $('quests').replaceChildren(...QUESTS.map(([name, pts], i) => {
    const li = document.createElement('li'), n = document.createElement('span'), d = document.createElement('div'), s = document.createElement('small'), b = document.createElement('b');
    n.className = 'n'; n.textContent = i + 1; d.textContent = name;
    s.textContent = i ? 'Not open yet. Needs the real board.' : total() === 300 ? 'Practice done. The last 200 points need the real board, and that part isn\'t open yet.' : `${total()} of 300 practice points so far. The last 200 need the real board.`;
    b.textContent = pts.toLocaleString('en-US');
    d.append(s); li.append(n, d, b);
    return li;
  }));
}

function remember(code) {
  const v = state.versions[lesson.id] ||= [];
  if (v[0]?.code === code) return;
  v.unshift({ code, at: Date.now() });
  v.length = Math.min(v.length, 20);
  save(); versions();
}
function versions() {
  const v = state.versions[lesson.id] || [];
  if (!v.length) { $('versions').innerHTML = '<li>Each version you run is saved here.</li>'; return; }
  $('versions').replaceChildren(...v.map((x, i) => {
    const li = document.createElement('li'), s = document.createElement('span'), b = document.createElement('button');
    s.textContent = `Version ${v.length - i}, ${new Date(x.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' })}`;
    b.type = 'button'; b.className = 'link'; b.textContent = 'Bring back';
    b.onclick = () => { stop(); setCode(x.code); };
    li.append(s, b);
    return li;
  }));
}
function setCode(code) { $('code').value = code; state.code[lesson.id] = code; save(); gutter(); }

function open(i, scroll = true) {
  stop();
  lesson = LESSONS[i] || LESSONS[0]; state.at = LESSONS.indexOf(lesson); save();
  for (const k of ['title', 'say', 'goal']) $(k).textContent = lesson[k];
  $('hintText').textContent = lesson.note; $('hintText').hidden = true;
  $('win').hidden = true;
  $('foil').hidden = !lesson.foil;
  $('board').classList.toggle('wired', !!lesson.foil);
  $('out').textContent = 'Nothing yet. Press Run.';
  setCode(state.code[lesson.id] ?? lesson.code);
  versions(); progress();
  if (scroll) $('lesson').scrollIntoView();
}

$('run').onclick = run;
$('hint').onclick = () => { $('hintText').hidden = !$('hintText').hidden; };
$('reset').onclick = () => { stop(); remember($('code').value); setCode(lesson.code); };
$('next').onclick = () => {
  const i = LESSONS.indexOf(lesson);
  if (i === LESSONS.length - 1) { stop(); $('after').scrollIntoView(); } else open(i + 1);
};
$('code').oninput = () => { state.code[lesson.id] = $('code').value; save(); gutter(); };
$('code').onkeydown = e => {
  const t = e.target;
  if (e.key !== 'Enter' || e.isComposing) return;     // Tab stays free for keyboard users
  const line = t.value.slice(0, t.selectionStart).split('\n').at(-1);
  const pad = line.match(/^ */)[0] + (/:\s*(#.*)?$/.test(line) ? '    ' : '');
  if (!pad) return;
  e.preventDefault();
  t.setRangeText('\n' + pad, t.selectionStart, t.selectionEnd, 'end');
  t.dispatchEvent(new Event('input'));
};
const foil = $('foil');
foil.onpointerdown = e => { foil.setPointerCapture(e.pointerId); setHeld(true); };
foil.onpointerup = foil.onpointercancel = foil.onblur = () => held && setHeld(false);
foil.onkeydown = e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); setHeld(true); } };
foil.onkeyup = () => setHeld(false);
foil.oncontextmenu = e => e.preventDefault();

$('replay').onclick = playIntro;

open(state.at, false);
Promise.race([isolate(), new Promise(r => setTimeout(r, 2500))]).then(() => { if (!state.seen) playIntro(); });
document.fonts?.ready.then(() => gutter());
