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
let introOpen = false, reloadLater = false, begun = false;
const reload = begin => { state.begin = begin; save(); sessionStorage.setItem('reloaded', '1'); location.reload(); };
async function isolate() {
  if (window.crossOriginIsolated || !('serviceWorker' in navigator)) return;
  try {
    await navigator.serviceWorker.register('sw.js');
    await navigator.serviceWorker.ready;
    if (sessionStorage.getItem('reloaded')) return;
    if (introOpen) { reloadLater = true; return; }
    reload(begun);                           // go back to the lesson if it was already open
    await new Promise(() => {});              // the page is about to go away
  } catch { /* the notice at the top explains it */ }
}
const start = () => { begun = true; open(state.at); $('title').focus(); };
const intro = makeIntro($('intro'), {
  onClose(begin) {
    introOpen = false; state.seen = true;
    if (reloadLater) return reload(begin);
    save(); if (begin) start();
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
const tell = text => { if ($('seen').textContent !== text) $('seen').textContent = text; };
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

function stop(keepLight) {
  worker?.terminate(); worker = null;
  clearInterval(timer);
  if (ledOn && !keepLight) setLed(false);
  $('run').innerHTML = 'Run <span>(cast)</span>';
  $('run').classList.remove('stop');
}
function run() {
  if (worker) { stop(); print('Stopped.\n'); tell('Stopped.'); return; }
  if (ledOn) setLed(false);
  $('out').textContent = '';
  gutter();
  // On a phone, bring the light and foil into view under the Stop button.
  if (matchMedia('(max-width: 55.99rem)').matches) $('run').scrollIntoView({ block: 'start' });
  if (!window.crossOriginIsolated) { tell($('cant').hidden ? 'Still getting the practice board ready. Try again in a few seconds.' : $('cant').textContent); return; }
  // Phone keyboards like to insert curly quotes, which are not valid code.
  const code = $('code').value.replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\u00a0/g, ' ');
  if (code !== $('code').value) $('code').value = code;
  remember(code);
  shared = new SharedArrayBuffer(4 * 50);
  setHeld(false);
  passed = false; check = makeCheck(lesson.check, text => passed || tell(text));
  $('run').textContent = 'Stop'; $('run').classList.add('stop');
  print('Starting...\n'); tell('Starting...');
  worker = new Worker('worker.js', { type: 'module' });
  worker.onerror = () => { stop(); tell('The practice board failed to load. Check your connection, then reload the page. Your code is saved.'); };
  worker.onmessage = ({ data }) => {
    if (data.type === 'started') {
      $('out').textContent = ''; tell(`Watching the light${lesson.foil ? ' and the foil' : ''}.`);
      timer = setInterval(() => {
        if (check.tick({ held, heldFor: performance.now() - changed, on: ledOn })) pass();
      }, 50);
    }
    if (data.type === 'out') print(data.text);
    if (data.type === 'led') { setLed(data.on); if (check.led(data.on, data.t)) pass(); }
    // Like a real board, the light stays the way the program left it.
    if (data.type === 'ended') {
      stop(true); print('Program finished.\n');
      if (!passed) tell(`The program finished, so the light is staying ${ledOn ? 'on' : 'off'}.`);
    }
    if (data.type === 'error') {
      const line = [...data.text.matchAll(/"main\.py", line (\d+)/g)].at(-1)?.[1];
      stop(true); print(data.text.trim() + '\n', true); gutter(+line);
      tell(`Stopped by an error${line ? ` on line ${line}` : ''}. Read it below.`);
    }
  };
  worker.postMessage({ code, shared });
}
function setHeld(v) {
  held = v; changed = performance.now();
  $('foil').classList.toggle('held', v);
  if (shared) Atomics.store(new Int32Array(shared), 1, v ? 1 : 0);
}

function total() { return LESSONS.reduce((n, l) => n + (state.done[l.id] ? l.points : 0), 0); }
function pass() {
  if (passed) return;
  passed = true; tell('Yes. That\'s it.');
  const first = !state.done[lesson.id];
  state.done[lesson.id] = true; save(); progress();
  const last = lesson === LESSONS.at(-1);
  $('winPts').textContent = first ? `+${lesson.points} points, ${total()} in all.` : 'Still works.';
  $('winText').textContent = lesson.win;
  $('next').textContent = last ? 'See the semester' : `Next: ${LESSONS[LESSONS.indexOf(lesson) + 1].title}`;
  if (!$('win').hidden) return;
  $('win').hidden = false;
  $('win').scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}
function progress() {
  $('points').textContent = $('total').textContent = total().toLocaleString('en-US');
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
  v.forEach((x, i) => { x.n ??= v.length - i; });       // saves made before versions had numbers
  v.unshift({ code, at: Date.now(), n: (v[0]?.n ?? 0) + 1 });
  v.length = Math.min(v.length, 20);
  save(); versions();
}
function versions() {
  const v = state.versions[lesson.id] || [];
  if (!v.length) { $('versions').innerHTML = '<li>Each version you run is saved here.</li>'; return; }
  $('versions').replaceChildren(...v.map((x, i) => {
    const li = document.createElement('li'), s = document.createElement('span'), b = document.createElement('button');
    s.textContent = `Version ${x.n ?? v.length - i}, ${new Date(x.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' })}`;
    b.type = 'button'; b.className = 'link'; b.textContent = 'Bring back';
    b.onclick = () => { stop(); remember($('code').value); setCode(x.code); };
    li.append(s, b);
    return li;
  }));
}
function setCode(code) {
  $('code').value = code;
  if (code === lesson.code) delete state.code[lesson.id]; else state.code[lesson.id] = code;    // only edits are saved
  save(); gutter();
}

function open(i, scroll = true) {
  stop();
  lesson = LESSONS[i] || LESSONS[0]; state.at = LESSONS.indexOf(lesson); save();
  for (const k of ['title', 'say', 'goal']) $(k).textContent = lesson[k];
  $('hintText').textContent = lesson.note; $('hintText').hidden = true;
  $('win').hidden = true;
  $('foil').hidden = !lesson.foil;
  $('board').classList.toggle('wired', !!lesson.foil);
  $('out').textContent = 'Nothing yet. Press Run.'; tell('Nothing running yet.');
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
// Typing through execCommand keeps Undo working. Setting the text directly would not.
const type = text => document.execCommand(text ? 'insertText' : 'delete', false, text);
function indent(t, out) {
  const { value, selectionStart: a, selectionEnd: b } = t, from = value.slice(0, a).lastIndexOf('\n') + 1;
  const many = value.slice(a, b).includes('\n');
  if (!out && !many) return type(' '.repeat(4 - (a - from) % 4));
  const old = many ? value.slice(from, b) : value.slice(from).match(/^ {0,4}/)[0];
  const now = out ? old.replace(/^ {1,4}/gm, '') : old.replace(/^(?=.)/gm, '    ');
  if (now === old) return false;                      // nothing to take away, so Shift+Tab moves on
  t.setSelectionRange(from, from + old.length); type(now);
  if (many) t.setSelectionRange(from, from + now.length);
  else t.setSelectionRange(Math.max(from, a - old.length), Math.max(from, b - old.length));
  return true;
}
let leaving = false;                                  // Esc, then Tab, leaves the editor
$('code').onblur = () => { leaving = false; };
$('code').onkeydown = e => {
  if (e.isComposing) return;
  if (e.key === 'Tab' && !leaving && indent(e.target, e.shiftKey)) e.preventDefault();
  if (e.key !== 'Shift') leaving = e.key === 'Escape';
  if (e.key !== 'Enter') return;
  const line = e.target.value.slice(0, e.target.selectionStart).split('\n').at(-1);
  const pad = line.match(/^ */)[0] + (/:\s*(#.*)?$/.test(line) ? '    ' : '');
  if (pad) { e.preventDefault(); type('\n' + pad); }
};
const foil = $('foil');
foil.onpointerdown = e => { foil.setPointerCapture(e.pointerId); setHeld(true); };
foil.onpointerup = foil.onpointercancel = foil.onblur = () => held && setHeld(false);
foil.onkeydown = e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); setHeld(true); } };
foil.onkeyup = () => setHeld(false);
foil.oncontextmenu = e => e.preventDefault();

$('replay').onclick = playIntro;

open(state.at, false);
if (state.begin) { delete state.begin; start(); }
const ready = isolate().then(() => { $('cant').hidden = window.crossOriginIsolated || reloadLater; });
Promise.race([ready, new Promise(r => setTimeout(r, 2500))]).then(() => { if (!state.seen && $('cant').hidden) playIntro(); });
document.fonts?.ready.then(() => gutter());
