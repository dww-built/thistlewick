// Heartbeat: the light beats like a heart. Touch a pin and it races. Let go and it calms down.
#include <Board.h>

const float kCalm = 55;     // beats a minute
const float kRacing = 165;

float speed = kCalm;  // beats a minute, right now
float beat = 0;       // where we are inside one beat, from 0 to 1

// One soft bump of light around `middle`.
float bump(float middle, float width) {
  const float distance = (beat - middle) / width;
  return exp(-distance * distance);
}

void setup() {
  board::begin("Heartbeat");
}

void loop() {
  static uint32_t before = millis();
  static uint32_t seen = 0;
  const uint32_t now = millis();
  const float seconds = (now - before) / 1000.0f;
  before = now;

  board::update();
  if (board::touches() != seen) {  // a new touch makes it jump straight away
    seen = board::touches();
    beat = 0;
  }

  // It speeds up in a second or so and needs about ten to settle.
  const float goal = board::touched() ? kRacing : kCalm;
  const float patience = board::touched() ? 0.7f : 5.0f;
  speed += (goal - speed) * min(1.0f, seconds / patience);
  beat += seconds * speed / 60;
  if (beat >= 1) beat -= 1;

  // Lub, then a softer dub.
  board::light(0.06f + 0.94f * bump(0.10f, 0.055f) + 0.55f * bump(0.36f, 0.06f));
  delay(2);
}
