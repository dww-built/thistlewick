import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCheck } from '../docs/checks.js';

// Repeats a list of [seconds lit, seconds dark] flashes. late: how late each sleep wakes up, in ms.
function flash(kind, list, late = 0) {
  let said = '', t = 0;
  const c = makeCheck(kind, s => { said = s; });
  for (let round = 0; round < 8; round++) for (const [lit, dark] of list) {
    if (c.led(true, t)) return 'pass';
    t += lit * 1000 + late;
    if (c.led(false, t)) return 'pass';
    t += dark * 1000 + late;
  }
  return said;
}

// A program that reads the foil every `loop` seconds, and someone who presses and lets go at the times in `holds` (ms).
function touch(holds, { loop = 0.2, light = held => held, offset = 0 } = {}) {
  let said = '', held = false, since = 0, on = false, next = offset;
  const c = makeCheck('touch', s => { said = s; }), heard = [];
  const moves = holds.flatMap(([a, b]) => [[a, true], [b, false]]);
  for (let t = 0; t < 12000; t += 50) {
    if (moves.length && t >= moves[0][0]) { held = moves.shift()[1]; since = t; }
    if (t >= next) { on = light(held, t); next = t + loop * 1000; }
    if (c.tick({ held, heldFor: t - since, on })) return 'pass';
    if (said && heard.at(-1) !== said) heard.push(said);
  }
  return heard;
}
const TWICE = [[1500, 2700], [4000, 5200]];

test('blink: the starter code scores nothing and is told why', () => {
  assert.match(flash('blink', [[1, 1]]), /every 2 seconds/);
  assert.match(flash('blink', [[.7, .7]]), /every 1.4 seconds/);
});
test('blink: twice as fast or better passes, even when sleeps wake up late', () => {
  for (const f of [[.5, .5], [.2, .2], [.1, .9], [.05, .05]]) assert.equal(flash('blink', [f]), 'pass', String(f));
  assert.equal(flash('blink', [[.5, .5]], 110), 'pass');
});
test('blink: too fast to see is not a blink', () => assert.match(flash('blink', [[.01, .01]]), /too fast/));

test('heartbeat: every reasonable heartbeat passes', () => {
  const beats = [[[.15, .15], [.15, 1]], [[.25, .4], [.25, 1]], [[.2, .5], [.2, 1]], [[.4, .4], [.4, 1]], [[.5, .2], [.5, 1]],
    [[.3, .3], [.3, 1]], [[.1, .1], [.3, 1]], [[.15, .15], [.15, 5]], [[.15, .15], [.15, .5]]];
  for (const b of beats) for (const late of [0, 30, 110]) assert.equal(flash('heartbeat', b, late), 'pass', `${JSON.stringify(b)} late ${late}`);
});
test('heartbeat: anything else is refused and told what is off', () => {
  assert.match(flash('heartbeat', [[1, 1]]), /same, 1 second\./);
  assert.match(flash('heartbeat', [[.02, .6]]), /same/);
  assert.match(flash('heartbeat', [[.3, .5], [.3, .75]]), /too alike: 0.5 seconds and 0.75 seconds/);
  assert.match(flash('heartbeat', [[.15, .15], [1, .15]]), /same/);                  // light and dark swapped
  assert.match(flash('heartbeat', [[.15, .15], [.15, .15], [.15, 1]]), /3 flashes/);
  assert.match(flash('heartbeat', [[.15, .9], [.15, 2.5]]), /closer/);
  assert.match(flash('heartbeat', [[.15, .15], [.15, .4]]), /about a second/);
  assert.match(flash('heartbeat', [[1, .2], [1, 1.2]]), /quicker/);
});

test('light checks: a light that never changes gets a message', () => {
  for (const kind of ['blink', 'heartbeat']) for (const [on, words] of [[true, /staying on/], [false, /staying off/]]) {
    let said = ''; const c = makeCheck(kind, s => { said = s; });
    for (let t = 0; t < 8000; t += 50) c.tick({ held: false, heldFor: t, on });
    assert.match(said, words);
  }
});

test('touch: a correct program passes, even with a slow loop', () => {
  for (const loop of [.05, .2, .5, 1]) for (let offset = 0; offset < 1000; offset += 50) {
    assert.equal(touch(TWICE, { loop, offset }), 'pass', `loop ${loop} offset ${offset}`);
  }
});
test('touch: one long hold says how far you have got', () => assert.match(touch([[1500, 4500]]).at(-1), /1 of 2/));
test('touch: quick taps are called taps', () => assert.match(touch([[1500, 1650], [2000, 2150]]).at(-1), /tap/));
test('touch: a light that stays off is refused', () => assert.match(touch(TWICE, { light: () => false }).at(-1), /stayed off/));
test('touch: a light that is always on is refused', () => assert.match(touch(TWICE, { light: () => true }).at(-1), /nobody/));
test('touch: a backwards light is refused', () => assert.match(touch(TWICE, { light: h => !h }).at(-1), /nobody/));
test('touch: a trigger too close to the resting number flickers, and is refused', () => {
  let seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  let passes = 0; for (let i = 0; i < 200; i++) passes += touch(TWICE, { light: h => h || rnd() < .5 }) === 'pass';
  assert.ok(passes <= 4, `${passes} of 200 flickering programs passed`);
});
test('touch: a trigger too close to the touched number drops out, and is refused', () => {
  let seed = 9; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  let passes = 0; for (let i = 0; i < 200; i++) passes += touch(TWICE, { light: h => h && rnd() < .5 }) === 'pass';
  assert.ok(passes <= 4, `${passes} of 200 passed`);
  let first = true; assert.match(touch(TWICE, { light: h => h && (first = !first) }).at(-1), /went out|stayed off/);
});
test('touch: the light blinking for one tick while the pin is set up is not a fault', () => {
  const c = makeCheck('touch', s => assert.fail(s));
  for (let t = 0; t < 1400; t += 50) c.tick({ held: false, heldFor: t, on: t === 700 });
});
