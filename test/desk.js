// What the install tests share: the few things a browser has and Node doesn't, a desk to put pretend boards on, and the
// site's own installer with the real engine and the real gadget files. Needs `npm run vendor` first.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PretendBoard, PretendSerial } from './pretend-board.js';

export const serial = new PretendSerial(), net = { missing: '' };
Object.defineProperty(globalThis.navigator, 'serial', { value: serial });
globalThis.window = globalThis;
globalThis.location = new URL('../docs/index.html', import.meta.url);
globalThis.FileReader = class extends EventTarget {
  readAsArrayBuffer(blob) { blob.arrayBuffer().then(b => { this.result = b; this.dispatchEvent(new Event('load')); }); }
};
globalThis.fetch = async url => net.missing && url.endsWith(net.missing) ? new Response('', { status: 404 }) : new Response(await readFile(new URL(url)));
console.log = console.error = console.debug = () => {};       // the engine talks a lot

export const site = await import('../docs/install.js');
export const events = [];
await site.watch({ gone: () => events.push('gone'), back: () => events.push('back') });
test.after(async () => { await site.hush(); serial.boards.forEach(b => clearInterval(b.clock)); });

// Puts a fresh board on the desk and picks it.
export async function fresh(options) {
  await site.hush();
  const board = serial.add(new PretendBoard(options));
  await site.pick();
  events.length = 0;
  return board;
}
export const wait = ms => new Promise(r => setTimeout(r, ms));
export const trouble = why => error => {
  assert.ok(error instanceof site.Trouble, String(error));
  assert.equal(error.why, why, String(error.cause));
  return true;
};
export const closed = board => assert.equal(board.readable, null, 'the port was left open');
export async function holds(board, id) {
  for (const [name, at] of [['bootloader', 0], ['partitions', 0x8000], ['boot_app0', 0xe000], [id, 0x10000]]) {
    const want = await readFile(new URL(`../docs/firmware/${name}.bin`, import.meta.url));
    assert.ok(want.equals(board.flash.subarray(at, at + want.length)), `${name} is not what's on the board`);
  }
}
