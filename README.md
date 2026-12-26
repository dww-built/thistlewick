# Thistlewick

Plug a XIAO ESP32-S3 into a laptop, pick one of four ready-made gadgets, and install it from the browser. Then build it into something. No accounts, no server, no tracking.

Live: https://dww-built.github.io/thistlewick/

| Gadget | What it does |
|---|---|
| Heartbeat | The light beats like a heart, and races when you touch the board. |
| Phone glow | Touch the board and a phone lights up and plays a sound. |
| Phone remote | A Bluetooth remote. Touch the board and the phone takes a photo. |
| Secret knock | Tap the right rhythm to read a hidden message. |

Installing needs Chrome or Edge on a computer. There is also a practice room: four short code lessons on a simulated board that runs real MicroPython.

## Run it here

    npm ci && npm run vendor
    python3 -m http.server 8791 --bind 127.0.0.1 -d docs

Then open http://localhost:8791

## Tests

`npm test` needs `npm run vendor` first, and a C++ compiler. It installs all four gadgets onto a pretend board with the real install engine, runs the gadgets' own code, and checks the lessons. It also runs on every pull request and before every publish.

## Change a gadget

The code is in `firmware/`. `firmware/build.sh` needs `arduino-cli` with the `esp32` core. It puts the finished programs in `docs/firmware/`. Commit those too: a test fails when they don't match the code.
