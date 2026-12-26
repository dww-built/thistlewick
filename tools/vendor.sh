#!/bin/sh
# Copies the two outside programs the site needs out of node_modules/. None of this is committed.
set -eu
cd "$(dirname "$0")/.."
cp node_modules/@micropython/micropython-webassembly-pyscript/micropython.mjs \
   node_modules/@micropython/micropython-webassembly-pyscript/micropython.wasm docs/vendor/

# The install engine. Split into pieces, so a browser only downloads the one for its chip.
rm -rf docs/vendor/installer
node_modules/.bin/esbuild tools/installer.js --bundle --format=esm --splitting --minify --log-level=warning --outdir=docs/vendor/installer
for package in esp-web-tools esptool-js pako; do cp "node_modules/$package/LICENSE" "docs/vendor/installer/LICENSE-$package.txt"; done
cp node_modules/atob-lite/LICENSE.md docs/vendor/installer/LICENSE-atob-lite.txt
