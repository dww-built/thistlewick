import { GADGETS, BUILDS } from './gadgets.js';
import { QUESTS, state, save, follow, lit, earned, total } from './state.js';
import { castle } from './castle.js';
import { desk, PADS, pictures, workbench, crest, seal, pane } from './art.js';
import { makeIntro } from './intro.js';
import * as usb from './install.js';

const $ = id => document.getElementById(id);
const number = n => n.toLocaleString('en-US');
const make = (tag, html = '', cls = '') => { const el = document.createElement(tag); el.innerHTML = html; el.className = cls; return el; };

$('badge').innerHTML = crest();
$('board').innerHTML = desk;
$('seal').innerHTML = seal();
$('workbench').innerHTML = workbench;

// ---- points
const NOTES = [
  () => earned(0) === 500 ? 'Done.' : `${earned(0)} points so far.`,
  () => earned(1) === 1000 ? 'Done.' : `${earned(1)} points so far.`,
  () => `Not all of it is open yet. The first 300 points are: <a href="practice.html">four short code lessons</a> in the practice room. ${earned(2)} points so far.`,
];
function scores() {
  $('points').textContent = earned(0);
  $('points2').textContent = number(earned(1));
  $('total').textContent = number(total());
  $('scene').innerHTML = castle(lit(), { id: 'hall', wide: true });
  $('map').innerHTML = castle(lit(), { id: 'map', map: true });
  $('steps').replaceChildren(...GADGETS.map((g, i) => {
    const b = make('button', `${pane(state.gadgets[g.id])}<span>${g.title}</span>`, state.gadgets[g.id] ? 'done' : '');
    b.type = 'button'; b.onclick = () => open(i);
    if (state.gadgets[g.id]) b.setAttribute('aria-label', `${g.title}, done`);
    if (g === gadget) b.setAttribute('aria-current', 'step');
    return b;
  }));
  for (const b of BUILDS) $(b.id).checked = !!state.builds[b.id];
  $('quests').replaceChildren(...QUESTS.map(([name, points], i) =>
    make('li', `<span class="n">${i + 1}</span><div>${name}<small>${NOTES[i]?.() ?? 'Not open yet.'}</small></div><b>${number(points)}</b>`)));
}

// ---- one gadget at a time
let gadget = GADGETS[0];
function open(i, scroll) {
  if (installing) return;
  gadget = GADGETS[i];
  const after = GADGETS[i + 1];
  $('title').textContent = gadget.title;
  $('say').textContent = gadget.say;
  $('why').textContent = gadget.why;
  $('picture').innerHTML = pictures[gadget.id];
  $('try').replaceChildren(...gadget.steps.map(s => make('li', s)));
  $('help').replaceChildren(...gadget.help.map(([q, a]) => make('p', `<b>${q}</b> ${a}`)));
  $('put').textContent = gadget.put;
  $('next').textContent = after ? `Next: ${after.title}` : 'Next: put one in something';
  $('next').onclick = () => after ? open(i + 1, true) : $('build').scrollIntoView();
  $('win').hidden = true;
  say('status', '');
  scores();
  if (scroll) { $('gadget').scrollIntoView(); $('title').focus({ preventScroll: true }); }
}

// ---- the board
const WHY = {
  none: 'No board picked. If the list was empty, try another cable. Some only carry power.',
  again: 'Ready now. Press it again.',
  offline: 'Couldn\'t download what it needs. Check the internet and try again. Your board is fine.',
  busy: 'Something else is using the board. Close other tabs and programs that talk to it, then try again.',
  gone: 'The board let go of the connection. That\'s normal the first time. Press Install again and pick it from the list.',
  silent: 'The board isn\'t answering. Unplug it. Hold the B button down while you plug it back in, then let go and press Install again.',
  chip: 'That\'s a different kind of board. These gadgets only fit the ESP32-S3.',
  stopped: 'It stopped halfway. Nothing is ruined. Press Install again.',
};
const STEPS = { initializing: 'Talking to the board...', preparing: 'Getting the files...', erasing: 'Wiping the board...', writing: 'Installing. Leave it plugged in.' };
const pads = [...$('board').querySelectorAll('.feel')];
let installing = false, holdB = false, turn = 0, away = 0;

function say(id, text, bad = false) {
  if ($(id).textContent !== text) $(id).textContent = text;
  $(id).classList.toggle('bad', bad);
}
const seen = text => say('seen', text);
const point = where => { $('board').dataset.at = where; };     // draws a ring around d0, r, b or light

// Runs for every report the board sends, five times a second.
function feel({ gadget: name, touch }) {
  const felt = PADS.filter((_, i) => touch[i] >= 8);
  pads.forEach((pad, i) => { pad.style.opacity = Math.min(1, touch[i] / 20); });
  for (const el of [$('board'), $('glow')]) el.classList.toggle('on', felt.length > 0);
  $('board').classList.toggle('beats', name === 'Heartbeat');
  if (felt.length) point('');
  seen(felt.length ? `It feels you on ${felt.join(' and ')}.` : `Running ${name}. Touch D0.`);
}
function unplugged() {
  $('board').classList.remove('plugged', 'on', 'beats');
  $('glow').classList.remove('on');
  pads.forEach(pad => { pad.style.opacity = 0; });
  seen(holdB ? 'Unplugged. Now hold B while you plug it back in.' : 'Unplugged. Want to clip something on? Now\'s the time.');
}
function connected() {
  clearTimeout(away);
  $('board').classList.add('plugged');
  seen('Plugged in.');
}
// Resolves false if the board says nothing for a while. It keeps listening either way.
async function hear() {
  const mine = ++turn, heard = await usb.listen(feel);
  if (!heard && mine === turn && usb.hasBoard()) seen('Plugged in, but it isn\'t running one of these gadgets.');
  return heard || mine !== turn;
}
function found() {
  connected();
  if (state.plug) return '';
  state.plug = true; save(); scores();
  return ' +100 points.';
}
function complain(id, error) {
  if (!(error instanceof usb.Trouble)) console.error(error);
  const why = error.why ?? 'stopped';
  say(id, WHY[why], true);
  $('any').hidden = why !== 'none';
  if (why === 'none') $(id).after($('any'));
  holdB = why === 'silent';
  point(holdB ? 'b' : '');
  if (usb.hasBoard() && !holdB) hear();
}

async function find(any) {
  if (installing) return;
  $('any').hidden = true;
  try { await usb.pick({ any }); } catch (error) { return complain('found', error); }
  say('found', `Found it.${found()} Now pick a gadget and install it.`);
  hear();
}
function busy(on) {
  installing = on;
  for (const b of [$('install'), $('find'), ...$('steps').children, $('next')]) b.setAttribute('aria-disabled', on);
  $('wick').hidden = !on;
}
function progress(step, percent) {
  const n = step === 'writing' ? percent : step === 'finished' ? 100 : 0;
  $('wick').firstElementChild.style.width = n + '%';
  $('wick').setAttribute('aria-valuenow', n);
  say('status', STEPS[step] ?? 'Starting it up...');
}
async function install() {
  if (installing) return;
  const { id, title } = gadget, first = !state.gadgets[id];
  busy(true); progress('initializing');
  $('win').hidden = $('any').hidden = true;
  turn++;                                                 // whatever was listening before doesn't matter now
  try {
    if (!usb.hasBoard()) await usb.pick();
    found();
    await usb.install(id, { wipe: $('wipe').checked, tell: progress });
  } catch (error) {
    busy(false);
    return complain('status', error);
  }
  busy(false);
  holdB = $('wipe').checked = false;
  state.gadgets[id] = true; save(); scores();
  $('winPoints').textContent = first ? `+100 points, ${number(total())} in all.` : 'Installed.';
  $('winText').textContent = `${title} is on your board, and it stays there when you unplug it. Now try it.`;
  $('win').hidden = false;
  $('win').scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
  say('status', '');
  point(id === 'heartbeat' ? 'light' : 'd0');
  if (await hear()) return;
  say('status', 'It\'s installed, but the board is quiet. Press R on the board once.');
  point('r');
}

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
$('find').onclick = () => find(false);
$('any').onclick = () => find(true);
$('install').onclick = install;
addEventListener('beforeunload', e => { if (installing) e.preventDefault(); });
if (usb.canInstall()) {
  usb.load().catch(() => {});                             // fetch it now, so the first click can open the list right away
  usb.watch({
    // A board drops off for a moment when it restarts. Only a longer gap means somebody unplugged it.
    gone() {
      if (installing) say('status', 'The board dropped off for a moment. Give it a few seconds.');
      clearTimeout(away); away = setTimeout(unplugged, 1200);
    },
    back() {
      connected();
      if (installing) return;
      if (!holdB) return hear();
      holdB = false; point('');
      say('status', 'It\'s back. Press Install again.');
    },
  });
} else {
  $('find').hidden = $('install').hidden = true;
  $('elsewhere').hidden = $('notHere').hidden = false;
}
$('send').textContent = navigator.share ? 'Send myself the link' : 'Copy the link';
$('send').onclick = async () => {
  const url = location.origin + location.pathname;
  try {
    if (navigator.share) await navigator.share({ title: document.title, url });
    else { await navigator.clipboard.writeText(url); $('send').textContent = 'Copied'; }
  } catch { /* they closed the share sheet */ }
};

// ---- quest 2
$('builds').replaceChildren(...BUILDS.map(b => {
  const li = make('li', `<label><input type="checkbox" id="${b.id}"><b>${b.title}</b></label><p>${b.text}</p>`);
  li.querySelector('input').onchange = e => { state.builds[b.id] = e.target.checked; save(); scores(); };
  return li;
}));

const intro = makeIntro($('intro'), {
  onClose(begin) {
    state.seen = 2; save();                               // 1 was the opening about code
    if (begin) { $('quest').scrollIntoView(); $('start').focus({ preventScroll: true }); }
  },
});
$('replay').onclick = () => intro.open();
follow(scores);
open(Math.max(0, GADGETS.findIndex(g => !state.gadgets[g.id])));
if (state.seen !== 2) intro.open();
