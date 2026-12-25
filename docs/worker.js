// Runs real MicroPython. Only the hardware (pin 21 light, touch pads, clock) is simulated.
import { loadMicroPython } from './vendor/micropython.mjs';

let touch = null;                       // Int32Array, one slot per GPIO, 1 = finger on it
const post = (type, data) => self.postMessage({ type, ...data });

// Rate limits, so a loop with no sleep cannot choke the page.
let windowStart = 0, sent = 0, pendingLed = null, out = '', lastOut = 0;
function flush(force) {
  const now = performance.now();
  if (now - windowStart > 16) { windowStart = now; sent = 0; }
  if (pendingLed && (force || sent < 20)) { post('led', pendingLed); pendingLed = null; sent++; }
  if (out && (force || now - lastOut > 100)) { post('out', { text: out.slice(-3000) }); out = ''; lastOut = now; }
}

const levels = {};
const board = {
  write(pin, value) {
    if (levels[pin] === value) return;
    levels[pin] = value;
    if (pin === 21) { pendingLed = { on: value === 0, t: performance.now() }; flush(false); }
  },
  level: pin => levels[pin] ?? 0,
  touch(pin) {
    const held = Atomics.load(touch, pin) === 1;
    return Math.round((held ? 58000 : 21000) + (Math.random() - 0.5) * (held ? 3000 : 800));
  },
  sleep(ms) {
    if (ms >= 5) flush(true);
    if (ms > 0) Atomics.wait(touch, 0, 0, ms);
  },
  now: () => Math.floor(performance.now()),
};

const SHIM = `
import sys, _board
class _M: pass
class Pin:
    IN = 1
    OUT = 3
    PULL_UP = 2
    PULL_DOWN = 1
    def __init__(self, id, mode=-1, pull=-1, value=None):
        if not isinstance(id, int) or id < 0 or id > 48:
            raise ValueError("invalid pin")
        self.id = id
        if value is not None:
            _board.write(id, 1 if value else 0)
    def value(self, v=None):
        if v is None:
            return _board.level(self.id)
        _board.write(self.id, 1 if v else 0)
    def __call__(self, v=None):
        return self.value(v)
    def on(self):
        self.value(1)
    def off(self):
        self.value(0)
class TouchPad:
    def __init__(self, pin):
        if not isinstance(pin, Pin) or not 1 <= pin.id <= 14:
            raise ValueError("invalid pin for touchpad")
        self._id = pin.id
    def read(self):
        return _board.touch(self._id)
_m = _M()
_m.Pin = Pin
_m.TouchPad = TouchPad
sys.modules["machine"] = _m
_t = _M()
_t.sleep = lambda s: _board.sleep(int(s * 1000))
_t.sleep_ms = lambda ms: _board.sleep(int(ms))
_t.ticks_ms = lambda: _board.now()
_t.ticks_diff = lambda a, b: a - b
_t.ticks_add = lambda a, b: a + b
_t.time = lambda: _board.now() // 1000
sys.modules["time"] = _t
`;

self.onmessage = async ({ data }) => {
  touch = new Int32Array(data.shared);
  try {
    const mp = await loadMicroPython({
      url: new URL('./vendor/micropython.wasm', import.meta.url).href,
      stdout: line => { out += line + '\n'; flush(false); },
      stderr: line => { out += line + '\n'; flush(false); },
      linebuffer: true,
    });
    mp.registerJsModule('_board', board);
    mp.runPython(SHIM);
    mp.globals.set('_src', data.code);
    post('started', {});
    // Compile under a file name so errors read like they do on a real board.
    mp.runPython('exec(compile(_src, "main.py", "exec"), {"__name__": "__main__"})');
    flush(true);
    post('ended', {});
  } catch (err) {
    flush(true);
    post('error', { text: String(err.message || err) });
  }
};
