// A knock is the rhythm of a few taps: how long you wait between them.
// No Arduino code in here, so firmware/test/logic_test.cpp can test it on a laptop.
#pragma once
#include <math.h>
#include <stdint.h>

struct Knock {
  static constexpr int kMinTaps = 3;
  static constexpr int kMaxTaps = 16;
  uint8_t taps = 0;
  uint16_t gap[kMaxTaps - 1] = {};  // milliseconds from one tap to the next
};

// True for the same rhythm at any speed. Nobody taps perfectly, so it allows some slack.
inline bool sameKnock(const Knock &a, const Knock &b) {
  if (a.taps != b.taps || a.taps < Knock::kMinTaps || a.taps > Knock::kMaxTaps) return false;
  const int gaps = a.taps - 1;
  float lengthA = 0, lengthB = 0;
  for (int i = 0; i < gaps; ++i) {
    lengthA += a.gap[i];
    lengthB += b.gap[i];
  }
  if (lengthA <= 0 || lengthB <= 0) return false;

  float total = 0;
  for (int i = 0; i < gaps; ++i) {
    // How far apart the two gaps are, where 1 is the size of an average gap.
    const float off = fabsf(a.gap[i] / lengthA - b.gap[i] / lengthB) * gaps;
    if (off > 0.30f) return false;
    total += off;
  }
  return total / gaps <= 0.14f;
}

// Collects taps until it goes quiet.
class KnockListener {
public:
  static constexpr uint32_t kQuietMs = 1200;

  void tap(uint32_t now) {
    if (heard_.taps > 0 && heard_.taps < Knock::kMaxTaps) heard_.gap[heard_.taps - 1] = now - lastAt_;
    if (heard_.taps < Knock::kMaxTaps) ++heard_.taps;
    lastAt_ = now;
  }

  // True once, when a knock has ended. The knock is copied to `out`.
  bool finished(uint32_t now, Knock &out) {
    if (heard_.taps == 0 || now - lastAt_ < kQuietMs) return false;
    out = heard_;
    heard_ = Knock();
    return true;
  }

  int taps() const { return heard_.taps; }

private:
  Knock heard_;
  uint32_t lastAt_ = 0;
};
