// Decides "touched" or "not touched" from the raw readings of one pin.
// No Arduino code in here, so firmware/test/logic_test.cpp can test it on a laptop.
#pragma once
#include <stdint.h>

class TouchPoint {
public:
  // Skin near a pin makes its reading go UP. These say how far above the resting value counts.
  // They are starting points: print the readings and tune them on a real board.
  static constexpr float kOn = 1.08f;
  static constexpr float kOff = 1.05f;
  static constexpr uint32_t kLearnMs = 300;    // the first look at a pin
  static constexpr uint32_t kSteadyMs = 20;    // shorter blips are noise
  static constexpr uint32_t kStuckMs = 30000;  // "touched" this long means somebody clipped on a wire

  // Call this about every 10 ms. Returns true while the pin is touched.
  bool update(uint32_t raw, uint32_t now) {
    if (raw == 0) return touched_;  // the reading failed
    if (resting_ == 0) {
      resting_ = raw;
      firstAt_ = now;
    }
    if (now - firstAt_ < kLearnMs) {
      resting_ += (raw - resting_) * 0.1f;
      return false;
    }

    const bool looksTouched = raw > resting_ * (touched_ ? kOff : kOn);
    if (looksTouched == touched_) {
      changing_ = false;
    } else if (!changing_) {
      changing_ = true;
      changingAt_ = now;
    } else if (now - changingAt_ >= kSteadyMs) {
      changing_ = false;
      touched_ = looksTouched;
      if (touched_) {
        ++touches_;
        touchedAt_ = now;
      }
    }

    if (touched_ && now - touchedAt_ >= kStuckMs) {
      touched_ = false;
      resting_ = raw;
    }
    // Follow the resting value, down fast and up slowly. Warm air and damp cloth are not touches.
    if (!touched_ && !looksTouched) {
      resting_ += (raw - resting_) * (raw < resting_ ? 0.1f : 0.002f);
    }
    level_ = raw / resting_;
    return touched_;
  }

  bool touched() const { return touched_; }
  uint32_t touches() const { return touches_; }                    // how many touches so far
  int percent() const { return (int)((level_ - 1) * 100 + 0.5f); }  // how far above resting right now

private:
  float resting_ = 0, level_ = 1;
  uint32_t firstAt_ = 0, changingAt_ = 0, touchedAt_ = 0, touches_ = 0;
  bool touched_ = false, changing_ = false;
};
