import test from 'node:test';
import assert from 'node:assert/strict';
import { site, fresh, trouble, closed } from './desk.js';
const { pick, install } = site;

test('a board that ignores the computer: told so, then holding B works', async () => {
  const board = await fresh({ deaf: true });
  await assert.rejects(install('heartbeat'), trouble('silent'));
  closed(board);
  await assert.rejects(install('heartbeat'), trouble('silent'));
  board.unplug();
  board.plugIn({ holdingB: true });
  await pick();
  await install('heartbeat');
  assert.equal(board.runs, 'Heartbeat');
});
