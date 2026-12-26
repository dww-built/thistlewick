#!/bin/sh
# Runs a gadget's real code and web page on this computer: firmware/test/serve.sh phone_glow 8792
set -eu
cd "$(dirname "$0")/.."
./pages.sh
mkdir -p build
c++ -std=c++17 -Wall -DGADGET="\"../$1/$1.ino\"" -I test -I test/pretend -I libraries/Gadget/src \
  test/serve.cpp libraries/Gadget/src/Board.cpp libraries/Gadget/src/Hotspot.cpp -o "build/serve_$1"
exec "build/serve_$1" "$2"
