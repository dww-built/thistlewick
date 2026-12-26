// Secret knock: tap the right rhythm and it opens. The phone page then shows a secret message.
// Once it is open, the page can change the message and record a new knock. Both stay on the board.
#include <Board.h>
#include <Hotspot.h>
#include <Knock.h>
#include <Preferences.h>
#include <mutex>
#include "page.h"  // build.sh makes this from page.html

const uint32_t kOpenFor = 60000;    // milliseconds
const uint32_t kRecordFor = 30000;  // give up on recording after this much silence
const size_t kLongestMessage = 400;
const char *kFirstMessage = "You found the secret. Now change it to one of yours.";
const Knock kFirstKnock = {5, {400, 200, 200, 400}};  // knock, knock-knock, knock, knock

enum Mode { kLocked, kOpen, kRecord, kRepeat };
const char *kModeNames[] = {"locked", "open", "record", "repeat"};

// The page and loop() run at the same time, so both take `turn` before they touch these.
std::mutex turn;
Mode mode = kLocked;
uint32_t modeAt = 0;     // when this mode started
const char *news = "";   // what just happened, for the page to say
uint32_t newsCount = 0;  // goes up each time, so the page notices the same news twice
uint32_t wrongAt = 0;
KnockListener ear;
Knock secret = kFirstKnock, attempt;
String message = kFirstMessage;
Preferences saved;  // stays on the board when the power is off

void go(Mode next, const char *what) {
  mode = next;
  modeAt = millis();
  news = what;
  ++newsCount;
}

void heard(const Knock &knock) {
  if (mode == kLocked) {
    if (knock.taps < Knock::kMinTaps) return;  // somebody brushed past it
    if (sameKnock(knock, secret)) return go(kOpen, "right");
    wrongAt = millis();
    go(kLocked, "wrong");
  } else if (mode == kRecord) {
    if (knock.taps < Knock::kMinTaps) return go(kRecord, "short");
    attempt = knock;
    go(kRepeat, "again");
  } else if (mode == kRepeat) {
    if (!sameKnock(knock, attempt)) return go(kRecord, "different");
    secret = knock;
    saved.putBytes("knock", &secret, sizeof(secret));
    go(kOpen, "saved");
  }
}

// Text inside JSON needs a backslash in front of quotes, and no raw line breaks.
String quoted(const String &text) {
  String out = "\"";
  for (const char c : text) {
    if (c == '"' || c == '\\') out += '\\';
    if (c == '\n') out += "\\n";
    else if ((uint8_t)c >= 32) out += c;
  }
  return out + "\"";
}

esp_err_t sendState(httpd_req_t *request) {
  String json;
  {
    std::lock_guard<std::mutex> hold(turn);
    json = String("{\"mode\":\"") + kModeNames[mode] + "\",\"taps\":" + ear.taps() + ",\"news\":\"" + news + "\",\"count\":" + newsCount;
    if (mode != kLocked) json += ",\"message\":" + quoted(message);  // never sent while it is locked
    json += "}";
  }
  return hotspot::sendJson(request, json.c_str());
}

esp_err_t refuse(httpd_req_t *request) {
  return httpd_resp_send_err(request, HTTPD_403_FORBIDDEN, "It is locked. Knock first.");
}

esp_err_t startRecording(httpd_req_t *request) {
  {
    std::lock_guard<std::mutex> hold(turn);
    if (mode == kLocked) return refuse(request);
    ear = KnockListener();
    go(kRecord, "record");
  }
  return sendState(request);
}

esp_err_t lockUp(httpd_req_t *request) {
  {
    std::lock_guard<std::mutex> hold(turn);
    ear = KnockListener();
    go(kLocked, "locked");
  }
  return sendState(request);
}

esp_err_t saveMessage(httpd_req_t *request) {
  char text[kLongestMessage + 1];
  if (request->content_len == 0 || request->content_len > kLongestMessage) {
    return httpd_resp_send_err(request, HTTPD_400_BAD_REQUEST, "The message is empty or too long.");
  }
  size_t got = 0;
  while (got < request->content_len) {
    const int n = httpd_req_recv(request, text + got, request->content_len - got);
    if (n <= 0) return ESP_FAIL;
    got += n;
  }
  text[got] = 0;
  {
    std::lock_guard<std::mutex> hold(turn);
    if (mode == kLocked) return refuse(request);
    message = text;
    saved.putString("message", message);
    go(kOpen, "written");
  }
  return sendState(request);
}

void setup() {
  board::begin("Secret knock");
  saved.begin("knock");
  if (saved.getBytesLength("knock") == sizeof(secret)) saved.getBytes("knock", &secret, sizeof(secret));
  message = saved.getString("message", kFirstMessage);

  if (!hotspot::begin("Thistlewick Knock", kPage)) board::giveUp();
  hotspot::answer("/knock", HTTP_GET, sendState);
  hotspot::answer("/record", HTTP_POST, startRecording);
  hotspot::answer("/message", HTTP_POST, saveMessage);
  hotspot::answer("/lock", HTTP_POST, lockUp);
}

void loop() {
  static uint32_t seen = 0;
  board::update();
  const uint32_t now = millis();

  std::unique_lock<std::mutex> hold(turn);
  if (board::touches() != seen) {
    seen = board::touches();
    board::flash();
    if (mode != kOpen) ear.tap(now);
  }
  Knock knock;
  if (ear.finished(now, knock)) heard(knock);
  if (mode == kOpen && now - modeAt >= kOpenFor) go(kLocked, "locked");
  if ((mode == kRecord || mode == kRepeat) && ear.taps() == 0 && now - modeAt >= kRecordFor) go(kOpen, "slow");
  const Mode current = mode;
  const bool wrong = wrongAt && now - wrongAt < 700;
  hold.unlock();

  if (wrong) board::light(now / 100 % 2);                              // quick blinks: not it
  else if (current == kOpen) board::light(0.8f + 0.2f * sin(now / 300.0f));  // bright: open
  else if (current != kLocked) board::light(now / 250 % 2 ? 0.4f : 0.1f);    // blinking slowly: recording
  else board::waitingLight(hotspot::phoneHere());
  delay(2);
}
