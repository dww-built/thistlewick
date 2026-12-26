// A pretend XIAO ESP32-S3 on a pretend USB port, for testing the installer without a board.
// It answers the chip's flashing protocol, keeps what gets written, and after a reset runs
// the gadget it finds in its memory: one status line every 200 ms, like the real gadgets.
// Works in Node and in a browser. The protocol, as the real chip speaks it:
// https://docs.espressif.com/projects/esptool/en/latest/esp32s3/advanced-topics/serial-protocol.html

const GADGETS = ['Heartbeat', 'Phone glow', 'Phone remote', 'Secret knock'];
const SYNC = 0x08, MEM_BEGIN = 0x05, MEM_END = 0x06, MEM_DATA = 0x07, WRITE_REG = 0x09, READ_REG = 0x0a, ATTACH = 0x0d,
  DEFL_BEGIN = 0x10, DEFL_DATA = 0x11, DEFL_END = 0x12, SECURITY = 0x14, ERASE = 0xd0;
const SPI_W0 = 0x60002058, FLASH_ID = 0x1740c8;      // 0x17: 8 MB
const int = (b, at) => (b[at] | b[at + 1] << 8 | b[at + 2] << 16 | b[at + 3] << 24) >>> 0;
const bytes = n => [n & 255, n >> 8 & 255, n >> 16 & 255, n >>> 24];
const lost = () => new DOMException('The device has been lost.', 'NetworkError');

async function inflate(chunks) {
  const out = new Response(new Blob(chunks).stream().pipeThrough(new DecompressionStream('deflate')));
  return new Uint8Array(await out.arrayBuffer());
}

export class PretendBoard extends EventTarget {
  // chip: 9 is an ESP32-S3. deaf: ignores the reset signal, like a program that took over the USB port.
  // busy: another program has the port. slow: milliseconds per block written.
  constructor({ chip = 9, deaf = false, busy = false, slow = 0 } = {}) {
    super();
    Object.assign(this, { chip, deaf, busy, slow });
    this.flash = new Uint8Array(8 * 1024 * 1024).fill(0xff);
    this.fingers = Array(9).fill(0);
    this.connected = true; this.readable = this.writable = null;
    this.mode = 'factory'; this.runs = ''; this.blocks = 0; this.unplugAt = Infinity; this.erased = 0;
    this.dtr = this.rts = this.download = this.held = false;
    this.clock = setInterval(() => this.#tick(), 200);
    this.clock.unref?.();
  }
  getInfo() { return { usbVendorId: 0x303a, usbProductId: 0x1001 }; }

  async open() {
    if (this.readable) throw new DOMException('The port is already open.', 'InvalidStateError');
    if (this.busy || !this.connected) throw new DOMException('Failed to open serial port.', 'NetworkError');
    this.readable = new ReadableStream({ start: c => { this.out = c; }, cancel: () => { this.out = null; } });
    this.writable = new WritableStream({ write: chunk => this.#hear(chunk) });
    this.packet = null;
  }
  async close() {
    if (!this.readable) throw new DOMException('The port is already closed.', 'InvalidStateError');
    if (this.readable.locked || this.writable.locked) throw new TypeError('The port is still in use.');
    this.readable = this.writable = this.out = null;
  }
  async setSignals({ dataTerminalReady: d, requestToSend: r }) {
    if (!this.readable) throw this.connected ? new DOMException('The port is closed.', 'InvalidStateError') : lost();
    this.dtr = d ?? this.dtr; this.rts = r ?? this.rts;
    if (this.deaf) return;
    // How the S3's own USB port reads these two lines: one alone asks for flashing mode, the other alone holds it in reset.
    if (this.dtr && !this.rts) this.download = true;
    if (this.rts && !this.dtr) this.held = true;
    if (!this.rts && this.held) { this.held = false; this.#boot(this.download); this.download = false; }
  }

  // ---- things a person does to the board
  plugIn({ holdingB = false } = {}) {
    if (holdingB) this.deaf = false;
    this.connected = true; this.#boot(holdingB);
    this.dispatchEvent(new Event('connect', { bubbles: true }));
  }
  unplug() {
    this.connected = false; this.mode = 'off'; this.runs = '';
    this.out?.error(lost()); this.readable = this.writable = this.out = null;
    this.dispatchEvent(new Event('disconnect', { bubbles: true }));
  }
  finger(pin, percent) { this.fingers[pin] = percent; }

  // ---- the chip
  #boot(download) {
    this.mode = download ? 'rom' : 'program';
    // 0xE9 is how every ESP32 program starts. No loader or no program: nothing runs.
    const app = this.flash.subarray(0x10000, 0x210000), good = this.flash[0] === 0xe9 && app[0] === 0xe9;
    const text = good && !download ? new TextDecoder('latin1').decode(app) : '';
    this.runs = GADGETS.find(name => text.includes(`\0${name}\0`)) || '';
    if (!download) this.#send(new TextEncoder().encode('ESP-ROM:esp32s3-20210327\r\n'));
  }
  #tick() {
    if (this.mode !== 'program' || !this.runs) return;
    this.#send(new TextEncoder().encode(JSON.stringify({ gadget: this.runs, touch: this.fingers }) + '\r\n'));
  }
  #send(data) { this.out?.enqueue(Uint8Array.from(data)); }
  #packet(data) { this.#send([0xc0, ...data.flatMap(b => b === 0xc0 ? [0xdb, 0xdc] : b === 0xdb ? [0xdb, 0xdd] : [b]), 0xc0]); }
  #answer(op, value = 0, data = [], status = 0) {
    const body = [...data, status, status ? 5 : 0];
    this.#packet([1, op, body.length, 0, ...bytes(value), ...body]);
  }

  async #hear(chunk) {
    if (!this.connected) throw lost();
    if (this.mode !== 'rom' && this.mode !== 'stub') return;     // a running program ignores all this
    for (const b of chunk) {
      if (b === 0xc0) {
        const got = this.packet; this.packet = [];
        if (got?.length) { this.packet = null; await this.#obey(Uint8Array.from(got)); }
      } else if (this.packet) {
        if (this.escaped) { this.packet.push(b === 0xdc ? 0xc0 : 0xdb); this.escaped = false; }
        else if (b === 0xdb) this.escaped = true;
        else this.packet.push(b);
      }
    }
  }
  async #obey(p) {
    const op = p[1], check = int(p, 4), data = p.subarray(8), block = data.subarray(16);
    const good = () => block.length === int(data, 0) && block.reduce((sum, b) => sum ^ b, 0xef) === check;
    switch (op) {
      case SYNC: for (let i = 0; i < 8; i++) this.#answer(op, this.mode === 'stub' ? 0 : 0x20120707); return;
      case SECURITY: return this.#answer(op, 0, [...bytes(0), 0, 0, 0, 0, 0, 0, 0, 0, ...bytes(this.chip), ...bytes(0)]);
      case READ_REG: return this.#answer(op, int(data, 0) === SPI_W0 ? FLASH_ID : 0);
      case WRITE_REG: case ATTACH: case MEM_BEGIN: return this.#answer(op);
      case MEM_DATA: return this.#answer(op, 0, [], good() ? 0 : 1);
      case MEM_END: this.#answer(op); this.mode = 'stub'; return this.#packet([...'OHAI'].map(c => c.charCodeAt()));
      case ERASE: this.flash.fill(0xff); this.erased++; return this.#answer(op);
      case DEFL_BEGIN: this.job = { size: int(data, 0), left: int(data, 4), at: int(data, 12), chunks: [] }; return this.#answer(op);
      case DEFL_DATA: {
        if (++this.blocks > this.unplugAt) return this.unplug();
        const { job } = this;
        if (!good() || int(data, 4) !== job.chunks.length) return this.#answer(op, 0, [], 1);
        if (this.slow) await new Promise(r => setTimeout(r, this.slow));
        job.chunks.push(block.slice());
        if (!--job.left) {
          const file = await inflate(job.chunks);
          if (file.length !== job.size) return this.#answer(op, 0, [], 1);
          this.flash.set(file, job.at);
        }
        return this.#answer(op);
      }
      case DEFL_END: return this.#answer(op, 0, [], this.job.left ? 1 : 0);
      default: return this.#answer(op, 0, [], 1);
    }
  }
}

// navigator.serial, holding the boards you give it. `picks` is what the person chooses in the list: a board, or null to cancel.
export class PretendSerial extends EventTarget {
  constructor(...boards) {
    super();
    this.boards = []; this.allowed = new Set(); this.asked = [];
    boards.forEach(b => this.add(b));
  }
  add(board) {
    this.boards.push(board); this.picks = board;
    // Real ports pass these two events up to navigator.serial.
    for (const type of ['connect', 'disconnect']) board.addEventListener(type, () => {
      if (!this.allowed.has(board)) return;
      const e = new Event(type); Object.defineProperty(e, 'target', { value: board }); this.dispatchEvent(e);
    });
    return board;
  }
  async requestPort(options = {}) {
    this.asked.push(options);
    if (!this.picks) throw new DOMException('No port selected by the user.', 'NotFoundError');
    this.allowed.add(this.picks);
    return this.picks;
  }
  async getPorts() { return this.boards.filter(b => b.connected && this.allowed.has(b)); }
}
