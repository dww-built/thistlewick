#!/bin/sh
# Builds the gadgets and puts what the web installer needs into docs/firmware/.
# Needs arduino-cli with the esp32 core. All four:  firmware/build.sh   Just one:  firmware/build.sh heartbeat
set -eu
cd "$(dirname "$0")"
BOARD=esp32:esp32:XIAO_ESP32S3:USBMode=hwcdc
ALL="heartbeat phone_glow phone_remote secret_knock"
OUT=../docs/firmware
mkdir -p "$OUT" build
./pages.sh

build() {
  # The prefix map keeps this computer's folder names out of the finished programs.
  arduino-cli compile --no-color --warnings all --fqbn "$BOARD" --libraries libraries \
    --build-property "compiler.cpp.extra_flags=-ffile-prefix-map=$PWD=firmware" \
    --build-path "build/$1" "$1" > "build/$1.log" 2>&1 || { cat "build/$1.log"; echo "$1: BUILD FAILED"; return 1; }
  cp "build/$1/$1.ino.bin" "$OUT/$1.bin"
  echo "$1: $(grep -c 'warning:' "build/$1.log" || true) warnings, $(wc -c < "$OUT/$1.bin" | tr -d ' ') bytes"
}

# Each build has its own folder, so they can run side by side.
for gadget in ${*:-$ALL}; do
  build "$gadget" &
  jobs="${jobs:-} $!"
done
failed=0
for job in $jobs; do wait "$job" || failed=1; done
[ "$failed" = 0 ] || exit 1
[ $# = 0 ] || exit 0

# The three small files every gadget shares. docs/install.js knows where on the board each one goes.
core=$(arduino-cli compile --show-properties=expanded --fqbn "$BOARD" heartbeat | sed -n 's/^build\.core\.path=//p')
cp "$core/../../tools/partitions/boot_app0.bin" "$OUT/boot_app0.bin"
for part in bootloader partitions; do
  for gadget in $ALL; do
    cmp "build/heartbeat/heartbeat.ino.$part.bin" "build/$gadget/$gadget.ino.$part.bin"
  done
  cp "build/heartbeat/heartbeat.ino.$part.bin" "$OUT/$part.bin"
done
./source-hash.sh > built-from.txt
