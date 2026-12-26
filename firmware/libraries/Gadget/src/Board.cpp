#include "Board.h"
#include "TouchPoint.h"

namespace {
constexpr uint8_t kPin[board::kPins] = {D0, D1, D2, D3, D4, D5, D8, D9, D10};
constexpr uint32_t kFullLight = 4095;  // 12 bits
constexpr float kFlashSeconds = 0.35f;

const char *gadgetName = "";
TouchPoint point[board::kPins];
float brightness = 0;
uint32_t flashedAt = 0;
bool flashing = false;

void showLight() {
  float level = brightness;
  if (flashing) {
    const float left = 1 - (millis() - flashedAt) / 1000.0f / kFlashSeconds;
    flashing = left > 0;
    level = max(level, left);
  }
  // Eyes notice small changes in the dark and miss them in the bright, so square the level.
  level = constrain(level, 0.0f, 1.0f);
  ledcWrite(LED_BUILTIN, (uint32_t)(level * level * kFullLight + 0.5f));
}

// One line of text for the web page: which gadget this is, and how strongly each pin feels a touch.
void report() {
  char line[160];
  int used = snprintf(line, sizeof(line), "{\"gadget\":\"%s\",\"touch\":[", gadgetName);
  for (int i = 0; i < board::kPins; ++i) {
    used += snprintf(line + used, sizeof(line) - used, "%s%d", i ? "," : "", point[i].percent());
  }
  snprintf(line + used, sizeof(line) - used, "]}");
  Serial.println(line);
}
}  // namespace

void board::begin(const char *gadget) {
  gadgetName = gadget;
  Serial.begin(115200);
  Serial.setTxTimeoutMs(0);  // never wait for a computer that is not there
  ledcAttach(LED_BUILTIN, 5000, 12);
  ledcOutputInvert(LED_BUILTIN, true);  // this light is wired backwards: LOW turns it on
  showLight();
}

void board::update() {
  static uint32_t readAt = 0, reportedAt = 0;
  const uint32_t now = millis();
  if (now - readAt >= 10) {
    readAt = now;
    for (int i = 0; i < kPins; ++i) point[i].update(touchRead(kPin[i]), now);
  }
  if (now - reportedAt >= 200) {
    reportedAt = now;
    report();
  }
  showLight();
}

void board::light(float level) { brightness = level; }

void board::flash() {
  flashedAt = millis();
  flashing = true;
}

void board::waitingLight(bool phone) {
  light(phone ? 0.25f : 0.35f - 0.3f * cos(millis() / 1000.0f * PI));
}

void board::giveUp() {
  for (;;) {
    light(millis() / 100 % 2);
    update();
    delay(5);
  }
}

bool board::touched(int pin) { return point[pin].touched(); }

bool board::touched() {
  for (const TouchPoint &p : point) {
    if (p.touched()) return true;
  }
  return false;
}

uint32_t board::touches(int pin) { return point[pin].touches(); }

uint32_t board::touches() {
  uint32_t total = 0;
  for (const TouchPoint &p : point) total += p.touches();
  return total;
}
