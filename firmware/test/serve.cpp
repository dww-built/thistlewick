// Runs one gadget's real code on a laptop, in real time, with its real web page on 127.0.0.1.
//   firmware/test/serve.sh phone_glow 8792
// Fingers come from the address bar: /_tap?pin=0 touches D0 once, /_tap?pin=0&gaps=400,200,200,400
// taps a rhythm (the numbers are the milliseconds between taps), /_tap?pin=6&hold=2000 holds D8.
#include <Arduino.h>
#include GADGET
#include <esp_http_server.h>

#include <arpa/inet.h>
#include <chrono>
#include <map>
#include <poll.h>
#include <sys/socket.h>
#include <thread>
#include <unistd.h>

static const auto started = std::chrono::steady_clock::now();
uint32_t pretend::now() { return 500 + std::chrono::duration_cast<std::chrono::milliseconds>(std::chrono::steady_clock::now() - started).count(); }
void pretend::sleep(uint32_t ms) { std::this_thread::sleep_for(std::chrono::milliseconds(ms)); }

static std::multimap<uint32_t, std::pair<uint8_t, bool>> fingers;  // when, which pin, down or up
static std::string number(const std::string &query, const char *name, const char *other) {
  const size_t at = query.find(std::string(name) + "=");
  return at == std::string::npos ? other : query.substr(at + strlen(name) + 1, query.find('&', at) - at - strlen(name) - 1);
}
static void tap(const std::string &query) {
  constexpr uint8_t kPins[] = {D0, D1, D2, D3, D4, D5, D8, D9, D10};
  const uint8_t pin = kPins[std::stoi(number(query, "pin", "0")) % 9];
  const uint32_t hold = std::stoi(number(query, "hold", "70"));
  uint32_t at = millis() + 20;
  std::string gaps = number(query, "gaps", "") + ",";
  for (;;) {
    fingers.insert({at, {pin, true}});
    fingers.insert({at + hold, {pin, false}});
    const size_t comma = gaps.find(',');
    if (comma == 0 || comma == std::string::npos) return;
    at += std::stoi(gaps.substr(0, comma));
    gaps.erase(0, comma + 1);
  }
}

static void answer(int phone) {
  std::string in;
  char bite[2048];
  size_t head = std::string::npos, want = 0;
  while (head == std::string::npos || in.size() < head + 4 + want) {
    const ssize_t n = read(phone, bite, sizeof bite);
    if (n <= 0) return;
    in.append(bite, n);
    if (head == std::string::npos && (head = in.find("\r\n\r\n")) != std::string::npos) {
      std::string lower = in.substr(0, head);
      for (char &c : lower) c = tolower(c);
      const size_t at = lower.find("content-length:");
      if (at != std::string::npos) want = std::stoul(lower.substr(at + 15));
    }
  }
  const bool post = in.rfind("POST", 0) == 0;
  std::string path = in.substr(in.find(' ') + 1);
  path.erase(path.find(' '));
  const std::string query = path.find('?') == std::string::npos ? "" : path.substr(path.find('?') + 1);
  path.erase(std::min(path.size(), path.find('?')));

  httpd_req_t r;
  if (path == "/_tap") tap(query), r.out = "ok";
  else r = pretend::request(post ? HTTP_POST : HTTP_GET, path, in.substr(head + 4));
  std::string out = "HTTP/1.1 " + r.status + "\r\nContent-Type: " + r.type + "\r\nContent-Length: " + std::to_string(r.out.size()) + "\r\nConnection: close\r\n";
  for (auto &h : r.headers) out += h.first + ": " + h.second + "\r\n";
  out += "\r\n" + r.out;
  for (size_t sent = 0; sent < out.size();) {
    const ssize_t n = write(phone, out.data() + sent, out.size() - sent);
    if (n <= 0) return;
    sent += n;
  }
}

int main(int, char **argv) {
  const int door = socket(AF_INET, SOCK_STREAM, 0), yes = 1;
  setsockopt(door, SOL_SOCKET, SO_REUSEADDR, &yes, sizeof yes);
  setsockopt(door, SOL_SOCKET, SO_NOSIGPIPE, &yes, sizeof yes);
  sockaddr_in here{};
  here.sin_family = AF_INET;
  here.sin_port = htons(atoi(argv[1]));
  here.sin_addr.s_addr = htonl(INADDR_LOOPBACK);
  if (bind(door, (sockaddr *)&here, sizeof here) || listen(door, 16)) return perror("can't open that port"), 1;
  signal(SIGPIPE, SIG_IGN);
  setup();
  printf("http://127.0.0.1:%s/\n", argv[1]);
  fflush(stdout);
  for (;;) {
    while (!fingers.empty() && fingers.begin()->first <= millis()) {
      pretend::finger(fingers.begin()->second.first, fingers.begin()->second.second);
      fingers.erase(fingers.begin());
    }
    loop();
    pollfd waiting{door, POLLIN, 0};
    if (poll(&waiting, 1, 0) > 0) {
      const int phone = accept(door, nullptr, nullptr);
      if (phone >= 0) answer(phone), close(phone);
    }
  }
}
