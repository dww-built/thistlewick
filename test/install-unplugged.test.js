import test from 'node:test';
import assert from 'node:assert/strict';
import { site, events, fresh, trouble, holds } from './desk.js';
const { install, hasBoard } = site;

test('unplugged halfway and plugged back in at once: told so, and the next try works', async () => {
  const board = await fresh();
  board.unplugAt = 5;
  let heardAfter;
  board.addEventListener('disconnect', () => {
    heardAfter = [...events];
    setTimeout(() => { board.unplugAt = Infinity; board.plugIn(); }, 100);
  }, { once: true });
  await assert.rejects(install('phone_glow'), trouble('stopped'));
  assert.deepEqual(heardAfter, ['gone'], 'the page should hear about it at once, not when the engine gives up');
  assert.equal(board.runs, '', 'half a program should not run');
  assert.equal(hasBoard(), true);
  await install('phone_glow');
  await holds(board, 'phone_glow');
  assert.equal(board.runs, 'Phone glow');
});
