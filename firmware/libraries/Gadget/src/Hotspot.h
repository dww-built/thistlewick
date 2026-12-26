// The board's own WiFi, with a web page that pops up on any phone that joins.
// No internet and no router: the phone talks straight to the board.
#pragma once
#include <Arduino.h>  // has to come first, the two disagree about a name otherwise
#include <esp_http_server.h>

namespace hotspot {
bool begin(const char *name, const char *page);  // turns on the WiFi and serves `page`
void answer(const char *path, httpd_method_t method, esp_err_t (*handler)(httpd_req_t *));
esp_err_t sendJson(httpd_req_t *request, const char *json);
bool phoneHere();  // has a phone joined?
}  // namespace hotspot
