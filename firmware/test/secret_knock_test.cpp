#include "check.h"
#include <WiFi.h>
#include "../secret_knock/secret_knock.ino"
#include <initializer_list>

static void knockWith(std::initializer_list<int> gaps) { tap(D0, 70, 0); for (int g : gaps) { run(g - 70); tap(D0, 70, 0); } }
static std::string state() { return pretend::request(HTTP_GET, "/knock").out; }
static bool has(const char *piece) { return state().find(piece) != std::string::npos; }

int main() {
  setup();
  check(pretend::wifiName == "Thistlewick Knock", "the WiFi has the name the instructions say");
  run(1000);
  check(has("\"mode\":\"locked\"") && !has("message"), "it starts locked and does not leak the message");
  check(pretend::request(HTTP_POST, "/record").status == "403 Error" && pretend::request(HTTP_POST, "/message", "hacked").status == "403 Error", "locked, it refuses changes");

  tap(D0, 70, 2000);
  check(has("\"news\":\"\""), "one stray touch is ignored");
  knockWith({300, 300, 300, 300});
  check(has("\"taps\":5"), "the page can show the taps as they come");
  run(1500);
  check(has("\"mode\":\"locked\"") && has("\"news\":\"wrong\""), "the wrong rhythm stays locked");
  knockWith({500, 250, 250, 500}); run(1500);
  check(has("\"mode\":\"open\"") && has("You found the secret"), "the right rhythm opens it, at another speed");
  run(61000);
  check(has("\"mode\":\"locked\"") && !has("message"), "it locks again after a minute");

  knockWith({400, 200, 200, 400}); run(1500);
  auto said = pretend::request(HTTP_POST, "/message", "Meet me \"backstage\"\nat 7 \\ bring caf\xc3\xa9");
  check(said.out.find("Meet me \\\"backstage\\\"\\nat 7 \\\\ bring caf\xc3\xa9") != std::string::npos, "a message with quotes and accents survives");
  check(pretend::request(HTTP_POST, "/message", std::string(401, 'x')).status == "400 Error" && pretend::request(HTTP_POST, "/message", "").status == "400 Error", "too long or empty is refused");

  pretend::request(HTTP_POST, "/record");
  check(has("\"mode\":\"record\""), "it can record a new knock");
  knockWith({300}); run(1500);
  check(has("\"news\":\"short\"") && has("\"mode\":\"record\""), "two taps are too few");
  knockWith({200, 200, 600}); run(1500);
  check(has("\"mode\":\"repeat\""), "it asks for the knock again");
  knockWith({600, 200, 200}); run(1500);
  check(has("\"mode\":\"record\"") && has("\"news\":\"different\""), "two different knocks start over");
  knockWith({200, 200, 600}); run(1500); knockWith({220, 190, 580}); run(1500);
  check(has("\"mode\":\"open\"") && has("\"news\":\"saved\""), "the same knock twice is saved");
  pretend::request(HTTP_POST, "/record"); run(31000);
  check(has("\"mode\":\"open\"") && has("\"news\":\"slow\""), "it gives up recording after a while");
  pretend::request(HTTP_POST, "/lock");
  check(has("\"mode\":\"locked\""), "it can be locked by hand");
  knockWith({400, 200, 200, 400}); run(1500);
  check(has("\"news\":\"wrong\""), "the old knock no longer works");

  // Pull the plug and start again.
  secret = kFirstKnock; message = kFirstMessage; mode = kLocked; ear = KnockListener();
  setup(); run(1000);
  knockWith({200, 200, 600}); run(1500);
  check(has("\"mode\":\"open\"") && has("backstage"), "the new knock and message survive a restart");
  return finish();
}
