#include "check.h"
#include "../heartbeat/heartbeat.ino"
#include <vector>

// Counts beats by watching the light come up from the dark twice: lub, then dub.
static int beatsIn(uint32_t ms) {
  int beats = 0;
  uint32_t lastPeak = 0;
  bool bright = false;
  for (const uint32_t end = clockMs + ms; clockMs < end;) {
    loop();
    const bool now = pretend::light() > 0.6f;  // only the lub gets this bright
    if (now && !bright && clockMs - lastPeak > 150) { ++beats; lastPeak = clockMs; }
    bright = now;
  }
  return beats;
}

int main() {
  setup();
  check(pretend::inverted, "the light is told it is wired backwards");
  run(3000);
  int calm = beatsIn(20000);
  check(calm >= 17 && calm <= 20, "calm is about 55 beats a minute");
  pretend::finger(D3, true); run(3000);
  int racing = beatsIn(10000);
  check(racing >= 26 && racing <= 29, "touched, it races at about 165");
  pretend::finger(D3, false); run(20000);
  int after = beatsIn(20000);
  check(after >= 17 && after <= 20, "let go, it calms down again");
  float darkest = 1, brightest = 0;
  for (int i = 0; i < 2000; ++i) { loop(); darkest = min(darkest, pretend::light()); brightest = max(brightest, pretend::light()); }
  check(darkest < 0.02f && brightest > 0.9f, "the light goes from nearly off to full");
  check(pretend::said.rfind("{\"gadget\":\"Heartbeat\",\"touch\":[", 0) == 0, "it tells the computer its name");
  printf("beats in 20 s calm %d, in 10 s racing %d, in 20 s after %d. light %.3f to %.3f. says %s\n", calm, racing, after, darkest, brightest, pretend::said.c_str());
  return finish();
}
