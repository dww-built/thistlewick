#include "Hotspot.h"
#include <DNSServer.h>
#include <WiFi.h>

namespace {
DNSServer dns;  // answers "where is that website?" with "right here", which makes the page pop up
httpd_handle_t server = nullptr;
const char *homePage = "";

esp_err_t sendPage(httpd_req_t *request) {
  httpd_resp_set_type(request, "text/html; charset=utf-8");
  httpd_resp_set_hdr(request, "Cache-Control", "no-store");
  return httpd_resp_send(request, homePage, HTTPD_RESP_USE_STRLEN);
}

// Phones test a new WiFi by asking for a page they know. Any page we do not have leads to ours.
esp_err_t sendHome(httpd_req_t *request, httpd_err_code_t) {
  httpd_resp_set_status(request, "302 Found");
  httpd_resp_set_hdr(request, "Location", "http://192.168.4.1/");
  return httpd_resp_send(request, "The page is at 192.168.4.1", HTTPD_RESP_USE_STRLEN);
}
}  // namespace

bool hotspot::begin(const char *name, const char *page) {
  homePage = page;
  if (!WiFi.AP.begin() || !WiFi.AP.create(name)) return false;
  WiFi.AP.enableDhcpCaptivePortal();
  if (!dns.start()) return false;

  httpd_config_t config = HTTPD_DEFAULT_CONFIG();
  config.stack_size = 8192;
  config.lru_purge_enable = true;  // phones open many connections: drop the oldest, not the newest
  if (httpd_start(&server, &config) != ESP_OK) return false;
  httpd_register_err_handler(server, HTTPD_404_NOT_FOUND, sendHome);
  answer("/", HTTP_GET, sendPage);
  return true;
}

void hotspot::answer(const char *path, httpd_method_t method, esp_err_t (*handler)(httpd_req_t *)) {
  const httpd_uri_t route = {.uri = path, .method = method, .handler = handler, .user_ctx = nullptr};
  ESP_ERROR_CHECK(httpd_register_uri_handler(server, &route));
}

esp_err_t hotspot::sendJson(httpd_req_t *request, const char *json) {
  httpd_resp_set_type(request, "application/json");
  httpd_resp_set_hdr(request, "Cache-Control", "no-store");
  return httpd_resp_send(request, json, HTTPD_RESP_USE_STRLEN);
}

bool hotspot::phoneHere() { return WiFi.AP.stationCount() > 0; }
