// Shared by the gadget tests: a pretend clock, pretend fingers, and pass or fail.
#pragma once
#include <Arduino.h>

static uint32_t clockMs = 500;
uint32_t pretend::now() { return clockMs; }
void pretend::sleep(uint32_t ms) { clockMs += ms; }

void setup();
void loop();
inline void run(uint32_t ms) { for (const uint32_t end = clockMs + ms; clockMs < end;) loop(); }
inline void tap(uint8_t pin, uint32_t down, uint32_t up) { pretend::finger(pin, true); run(down); pretend::finger(pin, false); run(up); }

static int failed = 0, passed = 0;
inline void check(bool ok, const char *what) { ok ? ++passed : ++failed; if (!ok) printf("FAILED: %s\n", what); }
inline int finish() { printf("%d passed, %d failed\n", passed, failed); return failed != 0; }
