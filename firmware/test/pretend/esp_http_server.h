#pragma once
#include <map>
#include <string>
typedef int esp_err_t;
constexpr esp_err_t ESP_OK = 0, ESP_FAIL = -1;
#define ESP_ERROR_CHECK(x) do { if ((x) != ESP_OK) abort(); } while (0)
constexpr int HTTPD_RESP_USE_STRLEN = -1;
enum httpd_method_t { HTTP_GET, HTTP_POST };
enum httpd_err_code_t { HTTPD_404_NOT_FOUND = 404, HTTPD_403_FORBIDDEN = 403, HTTPD_400_BAD_REQUEST = 400 };
struct httpd_req_t { size_t content_len = 0; std::string body, status = "200 OK", type = "text/html", out; size_t read = 0; std::map<std::string, std::string> headers; };
struct httpd_uri_t { const char *uri; httpd_method_t method; esp_err_t (*handler)(httpd_req_t *); void *user_ctx; };
struct httpd_config_t { size_t stack_size; bool lru_purge_enable; };
#define HTTPD_DEFAULT_CONFIG() httpd_config_t{4096, false}
typedef void *httpd_handle_t;

namespace pretend {
inline std::map<std::pair<int, std::string>, esp_err_t (*)(httpd_req_t *)> routes;
inline esp_err_t (*missing)(httpd_req_t *, httpd_err_code_t) = nullptr;
inline httpd_req_t request(httpd_method_t method, const std::string &path, const std::string &body = "") {
  httpd_req_t r;
  r.body = body;
  r.content_len = body.size();
  auto route = routes.find({method, path});
  if (route != routes.end()) route->second(&r);
  else missing(&r, HTTPD_404_NOT_FOUND);
  return r;
}
}  // namespace pretend

inline esp_err_t httpd_start(httpd_handle_t *h, const httpd_config_t *) { *h = (void *)1; return ESP_OK; }
inline esp_err_t httpd_register_err_handler(httpd_handle_t, httpd_err_code_t, esp_err_t (*f)(httpd_req_t *, httpd_err_code_t)) { pretend::missing = f; return ESP_OK; }
inline esp_err_t httpd_register_uri_handler(httpd_handle_t, const httpd_uri_t *u) { pretend::routes[{u->method, u->uri}] = u->handler; return ESP_OK; }
inline esp_err_t httpd_resp_set_type(httpd_req_t *r, const char *t) { r->type = t; return ESP_OK; }
inline esp_err_t httpd_resp_set_hdr(httpd_req_t *r, const char *k, const char *v) { r->headers[k] = v; return ESP_OK; }
inline esp_err_t httpd_resp_set_status(httpd_req_t *r, const char *s) { r->status = s; return ESP_OK; }
inline esp_err_t httpd_resp_send(httpd_req_t *r, const char *b, int n) { r->out = n < 0 ? std::string(b) : std::string(b, n); return ESP_OK; }
inline esp_err_t httpd_resp_send_err(httpd_req_t *r, httpd_err_code_t c, const char *m) { r->status = std::to_string(c) + " Error"; r->out = m; return ESP_OK; }
inline int httpd_req_recv(httpd_req_t *r, char *to, size_t n) { n = std::min(n, std::min<size_t>(7, r->body.size() - r->read)); memcpy(to, r->body.data() + r->read, n); r->read += n; return n; }  // in small bites, like WiFi
