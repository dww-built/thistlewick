// Whole installs onto a pretend board. The two slow ones have their own files, so all three run at once.
import test from 'node:test';
import assert from 'node:assert/strict';
import { site, serial, net, events, fresh, wait, trouble, closed, holds } from './desk.js';
const { pick, install, listen, hush, hasBoard } = site;

for (const [id, name] of [['heartbeat', 'Heartbeat'], ['phone_glow', 'Phone glow'], ['phone_remote', 'Phone remote'], ['secret_knock', 'Secret knock']])
  test(`${name}: every byte lands, it runs, and it reports what it feels`, async () => {
    const board = await fresh(), steps = [], heard = [];
    await install(id, { tell: (step, percent) => steps.push([step, percent]) });
    await holds(board, id);
    closed(board);
    assert.equal(board.runs, name);
    assert.deepEqual([...new Set(steps.map(s => s[0]))], ['initializing', 'preparing', 'writing', 'finished']);
    const percents = steps.filter(s => s[0] === 'writing').map(s => s[1]);
    assert.equal(percents.at(-1), 100);
    assert.deepEqual(percents, percents.toSorted((a, b) => a - b), 'the progress bar went backwards');
    board.finger(0, 31);
    assert.equal(await listen(r => heard.push(r)), true);
    assert.deepEqual(heard[0], { gadget: name, touch: [31, 0, 0, 0, 0, 0, 0, 0, 0] });
  });

test('a second gadget goes on without picking the board again', async () => {
  const board = await fresh(), asked = serial.asked.length;
  await install('heartbeat');
  await listen(() => {});
  await install('phone_remote');
  assert.equal(board.runs, 'Phone remote');
  assert.equal(serial.asked.length, asked);
});

test('another program has the port: told so, then it works once that is closed', async () => {
  const board = await fresh({ busy: true });
  await assert.rejects(install('heartbeat'), trouble('busy'));
  board.busy = false;
  await install('heartbeat');
  assert.equal(board.runs, 'Heartbeat');
});

test('a different chip is refused and left alone', async () => {
  const board = await fresh({ chip: 5 });
  await assert.rejects(install('heartbeat'), trouble('chip'));
  assert.equal(board.blocks, 0);
  assert.equal(hasBoard(), false);                     // so the next press shows the list again
  closed(board);
});

test('wipe clears what the last gadget saved, otherwise it stays', async () => {
  const board = await fresh();
  board.flash[0x9000] = 7;                             // where gadgets keep their settings
  await install('secret_knock');
  assert.equal(board.flash[0x9000], 7);
  await install('secret_knock', { wipe: true });
  assert.equal(board.flash[0x9000], 0xff);
  assert.equal(board.erased, 1);
  await holds(board, 'secret_knock');
});

test('a file that will not download: told so, board untouched', async () => {
  const board = await fresh();
  net.missing = 'bootloader.bin';
  await assert.rejects(install('heartbeat'), trouble('offline'));
  net.missing = '';
  assert.equal(board.blocks, 0);
  closed(board);
  await install('heartbeat');
});

test('the list of boards: cancelled, filtered, and unfiltered', async () => {
  await hush();
  const choice = serial.picks;
  serial.picks = null;
  await assert.rejects(pick(), trouble('none'));
  assert.deepEqual(serial.asked.at(-1), { filters: [{ usbVendorId: 0x303a }, { usbVendorId: 0x2886 }] });
  serial.picks = choice;
  await pick({ any: true });
  assert.deepEqual(serial.asked.at(-1), {});
});

test('unplug, clip something on, plug back in: the page hears it again', async () => {
  const board = await fresh(), heard = [];
  await install('heartbeat');
  assert.deepEqual(events, [], 'an install is not an unplug');
  assert.equal(await listen(() => {}), true);
  board.unplug();
  assert.deepEqual(events, ['gone']);
  assert.equal(hasBoard(), false);
  board.plugIn();
  assert.deepEqual(events, ['gone', 'back']);
  assert.equal(await listen(r => heard.push(r)), true);
});

test('a quiet board: says so, and still notices when it starts talking', async () => {
  const board = await fresh(), heard = [];
  assert.equal(await listen(r => heard.push(r), 300), false);
  board.runs = 'Heartbeat'; board.mode = 'program';
  await wait(500);
  assert.ok(heard.length > 0);
  await hush();
  closed(board);
  const count = heard.length;
  await wait(500);
  assert.equal(heard.length, count, 'still listening after hush');
});

test('noise and broken lines are skipped', async () => {
  const board = await fresh(), heard = [];
  board.mode = 'off';
  const first = listen(r => heard.push(r), 1000);
  await wait(50);
  const say = text => board.out.enqueue(new TextEncoder().encode(text));
  say('ouch":[1,2]}\r\nESP-ROM:esp32s3\r\n{"gadget":"Heart');
  say('beat","touch":[0,0,0,0,0,0,0,0,9]}\r\n{"gadget":7}\r\nnull\r\n');
  assert.equal(await first, true);
  assert.deepEqual(heard, [{ gadget: 'Heartbeat', touch: [0, 0, 0, 0, 0, 0, 0, 0, 9] }]);
});
