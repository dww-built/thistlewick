#!/bin/sh
# One hash over everything that ends up in the gadgets, so a test can tell when docs/firmware/ is out of date.
set -eu
cd "$(dirname "$0")"
find build.sh pages.sh libraries heartbeat phone_glow phone_remote secret_knock -type f ! -path '*/build/*' ! -name page.h ! -name .DS_Store |
  LC_ALL=C sort | xargs shasum -a 256 | shasum -a 256 | cut -d ' ' -f 1
