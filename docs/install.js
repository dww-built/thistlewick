// Puts a gadget onto the board over USB, then listens to what the board reports. No page code in here.
const FIRMWARE = new URL('firmware/', import.meta.url).href;
const SHARED = [['bootloader.bin', 0x0], ['partitions.bin', 0x8000], ['boot_app0.bin', 0xe000]], PROGRAM = 0x10000;
const MAKERS = [0x303a, 0x2886];                       // Espressif, Seeed
const sleep = ms => new Promise(r => setTimeout(r, ms));

// why: none (nobody picked a board), again (the browser wants a new click), offline, busy, gone, silent, chip, stopped
export class Trouble extends Error {
  constructor(why, cause) { super(why, { cause }); this.why = why; }
}

let engine, port = null, ear = null;

export const canInstall = () => 'serial' in navigator || 'usb' in navigator;
export const hasBoard = () => !!port;
export const load = () => engine ??= import('./vendor/installer/installer.js')
  .catch(e => { engine = undefined; throw new Trouble('offline', e); });

const ours = p => MAKERS.includes(p.getInfo().usbVendorId);
const known = async () => (await navigator.serial?.getPorts() ?? []).filter(p => ours(p) && p.connected !== false);

// Shows the browser's own list of boards. Has to run right after a click.
export async function pick({ any = false } = {}) {
  const { requestSerialPort } = await load();
  // Chrome on Android lists only Bluetooth here, so the engine talks to USB another way there.
  const phone = !('serial' in navigator) || /Android/.test(navigator.userAgent);
  try {
    port = await (phone ? requestSerialPort() : navigator.serial.requestPort(any ? {} : { filters: MAKERS.map(usbVendorId => ({ usbVendorId })) }));
  } catch (error) {
    throw new Trouble(error.name === 'SecurityError' ? 'again' : 'none', error);
  }
}

// tell(step, percent): initializing, preparing, erasing, writing. Resolves once the program is on the board.
export async function install(id, { wipe = false, tell = () => {} } = {}) {
  const { flash } = await load();
  await hush();
  const board = port, lost = () => port !== board || board.connected === false;
  const parts = [...SHARED, [`${id}.bin`, PROGRAM]].map(([path, offset]) => ({ path, offset }));
  let step, why, cause;
  try {
    await flash(event => {
      step = event.state;
      if (step !== 'error') return tell(step, event.details?.percentage ?? 0);
      const { error, details } = event.details;
      cause = details;
      why = { not_supported: 'chip', failed_firmware_download: 'offline' }[error]
        ?? (error !== 'failed_initialize' ? 'stopped' : lost() ? 'gone' : board.readable ? 'silent' : 'busy');
    }, board, FIRMWARE, { name: id, version: '1', builds: [{ chipFamily: 'ESP32-S3', parts }] }, wipe);
  } catch (error) { cause ??= error; }
  if (step !== 'finished') {
    // After some failures the engine leaves the port open, and the next try could never open it.
    await window.esploader?.transport.disconnect().catch(() => {});
    // Unplugged, or the wrong board: the next try has to show the list again.
    if (port === board && (board.connected === false || why === 'chip')) port = null;
  }
  if (step !== 'finished') throw new Trouble(why ?? 'stopped', cause);
}

// The gadgets report five times a second: {"gadget":"Heartbeat","touch":[0,0,0,0,0,0,0,0,0]}
// touch is percent above resting, for D0 to D5, then D8 to D10.
function report(line) {
  try {
    const { gadget, touch } = JSON.parse(line);
    return typeof gadget === 'string' && touch?.length === 9 ? { gadget, touch } : null;
  } catch { return null; }                             // start-up messages, or half a line
}

// Calls tell(report) for every report until hush(). Resolves true at the first one, or false if the board stays quiet.
export async function listen(tell, wait = 8000) {
  await hush();
  const me = ear = { quiet: false };
  let heard;
  const first = new Promise(r => { heard = r; });
  me.done = (async () => {
    const board = await reopen(me), words = new TextDecoder();
    let text = '';
    while (board?.readable && !me.quiet) {
      const reader = me.reader = board.readable.getReader();
      try {
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          const lines = (text + words.decode(value, { stream: true })).split('\n');
          text = lines.pop().slice(-500);
          for (const got of lines.map(report)) if (got && !me.quiet) { heard(true); tell(got); }
        }
      } catch { /* noise on the line, or the board was unplugged */ } finally { reader.releaseLock(); }
    }
    await board?.close().catch(() => {});
  })();
  return Promise.race([first, me.done.then(() => false), sleep(wait).then(() => false)]);
}
export async function hush() {
  if (!ear) return;
  const me = ear;
  me.quiet = true;
  await me.reader?.cancel().catch(() => {});
  await me.done;
  if (ear === me) ear = null;
}
// The board can drop off USB for a moment while a new program starts.
async function reopen(me) {
  for (let tries = 0; tries < 12 && !me.quiet; tries++) {
    for (const p of new Set([port, ...await known()])) {
      if (!p) continue;
      try { await p.open({ baudRate: 115200 }); port = p; return p; } catch { /* not this one, or not yet */ }
    }
    await sleep(300);
  }
}

// Tells the page when the board is unplugged and when it comes back. A board used here before is allowed again without asking.
export async function watch({ gone, back }) {
  navigator.serial?.addEventListener('disconnect', e => {
    if (e.target !== port) return;
    port = null;
    gone();
  });
  navigator.serial?.addEventListener('connect', e => {
    if (!ours(e.target)) return;
    port = e.target;
    back();
  });
  const [first] = await known();
  if (first && !port) { port = first; back(); }
}
