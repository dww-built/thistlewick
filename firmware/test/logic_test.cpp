// Tests for the touch and knock logic. They run on a laptop, no board needed:
//   c++ -std=c++17 -I firmware/libraries/Gadget/src firmware/test/logic_test.cpp -o /tmp/logic_test && /tmp/logic_test
#include <stdio.h>
#include <random>
#include <vector>
#include "Knock.h"
#include "TouchPoint.h"

static int failed = 0, passed = 0;
static void check(bool ok, const char *what) {
  ok ? ++passed : ++failed;
  if (!ok) printf("FAILED: %s\n", what);
}

// A pretend pin. One reading every 10 ms, with a little noise, like the real thing.
struct Pin {
  TouchPoint point;
  uint32_t now = 1000;
  std::mt19937 rng{7};
  float noise = 0.005f;
  void run(uint32_t ms, float raw) {
    std::normal_distribution<float> wobble(1.0f, noise);
    for (uint32_t t = 0; t < ms; t += 10, now += 10) point.update((uint32_t)(raw * wobble(rng)), now);
  }
};

static void touchTests() {
  { Pin p; p.run(2000, 24000);
    check(!p.point.touched() && p.point.touches() == 0, "a quiet pin is not touched");
    p.run(100, 40000); check(p.point.touched(), "a finger counts within 100 ms");
    p.run(100, 24000); check(!p.point.touched(), "letting go counts within 100 ms");
    check(p.point.touches() == 1, "one touch is counted once"); }
  { Pin p; p.run(2000, 24000);
    for (int i = 0; i < 5; ++i) { p.run(60, 40000); p.run(90, 24000); }
    check(p.point.touches() == 5, "five quick taps are five touches"); }
  { Pin p; p.run(2000, 24000); p.run(10, 90000); p.run(500, 24000);
    check(p.point.touches() == 0, "a single wild reading is ignored"); }
  { Pin p; p.noise = 0.015f; p.run(60000, 24000);
    check(p.point.touches() == 0, "a noisy pin stays quiet for a minute"); }
  { Pin p; p.run(2000, 40000); p.run(500, 24000); p.run(200, 24000);
    check(!p.point.touched(), "a finger on the pin at power up does not get stuck");
    p.run(100, 40000); check(p.point.touched(), "and the next touch works"); }
  { Pin p; p.run(2000, 24000); p.run(29000, 60000); check(p.point.touched(), "a wire clipped on looks like a touch at first");
    p.run(2000, 60000); check(!p.point.touched(), "then the pin learns the wire");
    p.run(100, 75000); check(p.point.touched(), "and touching the wire counts");
    p.run(200, 60000); check(!p.point.touched(), "and letting go of the wire counts");
    p.run(500, 24000); check(!p.point.touched(), "taking the wire off is not a touch");
    p.run(100, 40000); check(p.point.touched(), "and the bare pin works again"); }
  { Pin p; p.run(2000, 50000); p.run(200, 55500); check(p.point.touched(), "a touch through thin fabric counts (11% up)"); }
  { Pin p; p.run(2000, 24000);
    for (int i = 0; i < 300; ++i) p.run(100, 24000.0f * (1.0f + 0.15f * i / 300));
    check(p.point.touches() == 0, "15% of slow drift over 30 seconds is not a touch"); }
  { Pin p; p.run(2000, 24000); for (int i = 0; i < 20; ++i) p.point.update(0, p.now += 10);
    p.run(200, 24000); check(p.point.touches() == 0, "failed readings of zero are ignored"); }
}

static Knock knock(std::vector<int> gaps) {
  Knock k; k.taps = gaps.empty() ? 0 : gaps.size() + 1;
  for (size_t i = 0; i < gaps.size(); ++i) k.gap[i] = gaps[i];
  return k;
}

static void knockTests() {
  const Knock shave = knock({400, 200, 200, 400});
  check(sameKnock(shave, shave), "a knock matches itself");
  check(sameKnock(shave, knock({800, 400, 400, 800})), "half speed still matches");
  check(sameKnock(shave, knock({260, 130, 130, 260})), "faster still matches");
  check(sameKnock(shave, knock({440, 185, 215, 370})), "small human mistakes match");
  check(!sameKnock(shave, knock({300, 300, 300, 300})), "five even taps do not match");
  check(!sameKnock(shave, knock({200, 200, 400, 400})), "the same gaps in another order do not match");
  check(!sameKnock(shave, knock({400, 200, 200})), "one tap short does not match");
  check(!sameKnock(shave, knock({400, 200, 200, 400, 200})), "one tap extra does not match");
  check(!sameKnock(knock({300}), knock({300})), "two taps are too few to be a secret");
  check(!sameKnock(knock({}), knock({})), "nothing does not match nothing");
  check(!sameKnock(knock({0, 0}), knock({0, 0})), "zero gaps do not match");

  // How often does a sloppy but honest knock get in, and how often does a random one?
  std::mt19937 rng(11);
  std::normal_distribution<float> sloppy(1.0f, 0.10f);
  std::uniform_int_distribution<int> any(120, 700);
  int in = 0, luck = 0; const int tries = 20000;
  for (int i = 0; i < tries; ++i) {
    in += sameKnock(shave, knock({(int)(400 * sloppy(rng)), (int)(200 * sloppy(rng)), (int)(200 * sloppy(rng)), (int)(400 * sloppy(rng))}));
    luck += sameKnock(shave, knock({any(rng), any(rng), any(rng), any(rng)}));
  }
  printf("right rhythm, 10%% sloppy: gets in %.1f%%. random five taps: %.1f%%\n", 100.0 * in / tries, 100.0 * luck / tries);
  check(in > tries * 0.95, "a 10% sloppy knock gets in at least 95% of the time");
  check(luck < tries * 0.05, "a random knock gets in less than 5% of the time");

  KnockListener ear; Knock heard;
  check(!ear.finished(5000, heard), "silence is not a knock");
  for (uint32_t t : {1000u, 1400u, 1600u, 1800u, 2200u}) ear.tap(t);
  check(ear.taps() == 5, "the listener counts the taps");
  check(!ear.finished(2600, heard), "the knock is not over yet");
  check(ear.finished(3500, heard), "quiet ends the knock");
  check(sameKnock(heard, shave), "the listener measured the rhythm");
  check(!ear.finished(3600, heard) && ear.taps() == 0, "each knock is reported once");
  for (uint32_t t = 0; t < 40; ++t) ear.tap(10000 + t * 100);
  check(ear.finished(20000, heard) && heard.taps == Knock::kMaxTaps, "a very long knock stops at the limit");
}

int main() {
  touchTests();
  knockTests();
  printf("%d passed, %d failed\n", passed, failed);
  return failed != 0;
}
