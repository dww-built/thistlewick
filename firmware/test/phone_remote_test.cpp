#include "check.h"
#include "../phone_remote/phone_remote.ino"

// Reads the button list the way a phone does: which button is on which bit?
static int bitOf(uint8_t button) {
  int bit = 0;
  for (size_t i = 0; i + 1 < pretend::buttons.size(); i += 1 + (pretend::buttons[i] & 3)) {
    if ((pretend::buttons[i] & 0xfc) != 0x08) continue;            // not a "usage" line
    if (pretend::buttons[i + 1] == 0x01) continue;                 // the name of the whole remote
    if (pretend::buttons[i + 1] == button) return bit;
    ++bit;
  }
  return -1;
}

int main() {
  setup();
  check(pretend::advertising == 1, "it can be found by a phone");
  check(bitOf(0xE9) == 0 && (1 << bitOf(0xE9)) == kVolumeUp, "the phone reads our volume bit as volume up");
  check((1 << bitOf(0xCD)) == kPlayPause, "the phone reads our play bit as play or pause");
  pretend::joined({}, {});
  check(pretend::pairing == 1, "it asks the phone to pair");
  run(1000);
  check(pretend::sent.empty(), "no touch, no press");

  tap(D0, 120, 500);
  check(pretend::sent.size() == 2 && pretend::sent[0].second == kVolumeUp && pretend::sent[1].second == 0, "a quick touch is volume up, pressed and let go");
  check(pretend::sent.size() == 2 && pretend::sent[1].first - pretend::sent[0].first >= 40, "the press lasts long enough to count");
  pretend::sent.clear();
  tap(D0, 1500, 500);
  check(pretend::sent.size() == 2 && pretend::sent[0].second == kPlayPause && pretend::sent[1].second == 0, "a long touch is play or pause, once");
  pretend::sent.clear();
  for (int i = 0; i < 4; ++i) tap(D5, 100, 200);
  check(pretend::sent.size() == 8, "four quick touches are four photos");
  pretend::left({}, {}, 0x13);
  check(pretend::advertising == 2, "when the phone goes away it can be found again");
  return finish();
}
