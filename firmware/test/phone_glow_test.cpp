#include "check.h"
#include <WiFi.h>
#include "../phone_glow/phone_glow.ino"

int main() {
  setup();
  check(pretend::wifiName == "Thistlewick Glow", "the WiFi has the name the instructions say");
  auto page = pretend::request(HTTP_GET, "/");
  check(page.out.find("<title>Phone glow</title>") != std::string::npos && page.out.find("</html>") != std::string::npos, "it serves the whole page");
  check(page.type == "text/html; charset=utf-8", "as a web page");
  for (const char *probe : {"/hotspot-detect.html", "/generate_204", "/anything"}) {
    auto r = pretend::request(HTTP_GET, probe);
    check(r.status == "302 Found" && r.headers["Location"] == "http://192.168.4.1/" && !r.out.empty(), "a phone's own test page leads to ours");
  }
  run(1000);
  check(pretend::request(HTTP_GET, "/touches").out == "{\"touches\":[0,0,0,0,0,0,0,0,0],\"held\":false}", "nothing touched yet");
  tap(D0, 60, 100); tap(D0, 60, 100); tap(D10, 60, 100);
  check(pretend::request(HTTP_GET, "/touches").out == "{\"touches\":[2,0,0,0,0,0,0,0,1],\"held\":false}", "quick touches are counted, by pin");
  pretend::finger(D8, true); run(100);
  check(pretend::request(HTTP_GET, "/touches").out == "{\"touches\":[2,0,0,0,0,0,1,0,1],\"held\":true}", "and it knows one is being held");
  check(pretend::light() > 0.5f, "the board's own light flashes too");
  return finish();
}
