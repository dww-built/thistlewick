// Phone glow: the board makes its own WiFi and a web page.
// Touch a pin, and the phone showing that page lights up and plays a note.
#include <Board.h>
#include <Hotspot.h>
#include "page.h"  // build.sh makes this from page.html

// The page asks this many times a second. Counting touches means it never misses a quick one.
esp_err_t sendTouches(httpd_req_t *request) {
  char json[160];
  int used = snprintf(json, sizeof(json), "{\"touches\":[");
  bool held = false;
  for (int i = 0; i < board::kPins; ++i) {
    used += snprintf(json + used, sizeof(json) - used, "%s%lu", i ? "," : "", (unsigned long)board::touches(i));
    held = held || board::touched(i);
  }
  snprintf(json + used, sizeof(json) - used, "],\"held\":%s}", held ? "true" : "false");
  return hotspot::sendJson(request, json);
}

void setup() {
  board::begin("Phone glow");
  if (!hotspot::begin("Thistlewick Glow", kPage)) board::giveUp();
  hotspot::answer("/touches", HTTP_GET, sendTouches);
}

void loop() {
  static uint32_t seen = 0;
  board::update();
  if (board::touches() != seen) {
    seen = board::touches();
    board::flash();
  }
  board::waitingLight(hotspot::phoneHere());
  delay(2);
}
