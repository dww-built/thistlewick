// What this browser remembers, and how many points it's worth. Both pages use this. Nothing leaves the browser.
import { GADGETS, BUILDS } from './gadgets.js';
import { LESSONS } from './lessons.js';

const SLOT = 'thistlewick-v1';
const read = () => { try { return JSON.parse(localStorage.getItem(SLOT)) ?? {}; } catch { return {}; } };
export const state = { done: {}, code: {}, versions: {}, at: 0, plug: false, gadgets: {}, builds: {}, ...read() };
export const save = () => { try { localStorage.setItem(SLOT, JSON.stringify(state)); } catch { /* private window */ } };

// Another tab may have newer points. So may this page, after the Back button brings an old copy of it back.
export function follow(redraw) {
  const again = () => { Object.assign(state, read()); redraw(); };
  addEventListener('storage', e => { if (e.key === SLOT) again(); });
  addEventListener('pageshow', e => { if (e.persisted) again(); });
}

export const QUESTS = [
  ['Plug it in and install all four gadgets', 500],
  ['Build one into something you\'d wear or use', 1000],
  ['Look inside one, then have an AI change it', 1500],
  ['Describe your own gadget to an AI and improve it over 3 rounds', 2000],
  ['Find out why something broke, fix it, say why', 1500],
  ['Wear something you made for a whole evening', 1500],
  ['Final: a different board, your idea, no person helping', 2000],
];

const count = (things, done) => things.filter(t => done[t.id]).length;
const WORTH = [100, 250, 75];                            // points for one finished thing in quests 1, 2 and 3
// Finished things per quest. The castle lights one window for each.
export const lit = () => [(state.plug ? 1 : 0) + count(GADGETS, state.gadgets), count(BUILDS, state.builds), count(LESSONS, state.done)];
export const earned = quest => lit()[quest] * WORTH[quest];
export const total = () => WORTH.reduce((sum, _, quest) => sum + earned(quest), 0);
