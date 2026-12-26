#!/bin/sh
# Turns each gadget's page.html into page.h, so the page travels inside the program.
set -eu
cd "$(dirname "$0")"
for page in */page.html; do
  { printf 'const char kPage[] = R"page(' && cat "$page" && printf ')page";\n'; } > "${page%.html}.h"
done
