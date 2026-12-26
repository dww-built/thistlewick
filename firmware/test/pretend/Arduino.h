// A pretend XIAO ESP32-S3: just enough Arduino to run the real gadget code on a laptop.
// The clock is pretend too, so a minute of gadget time takes a moment. See serve.cpp for real time.
#pragma once
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <string>

constexpr uint8_t D0 = 1, D1 = 2, D2 = 3, D3 = 4, D4 = 5, D5 = 6, D8 = 7, D9 = 8, D10 = 9, LED_BUILTIN = 21;
constexpr double PI = 3.14159265358979;
using std::max;
using std::min;
template <class T> T constrain(T x, T low, T high) { return x < low ? low : x > high ? high : x; }

namespace pretend {
inline uint32_t touch[10] = {};  // what touchRead() gives, by GPIO number
inline uint32_t duty = 0;        // what the light was last told
inline bool inverted = false;
inline std::string said;         // the last line sent to the computer
uint32_t now();
void sleep(uint32_t ms);
inline float light() { return duty / 4095.0f; }
inline void finger(uint8_t pin, bool on) { touch[pin] = on ? 42000 : 24000; }
struct Ready { Ready() { std::fill(touch, touch + 10, 24000); } };
inline Ready ready;
}  // namespace pretend

inline uint32_t millis() { return pretend::now(); }
inline void delay(uint32_t ms) { pretend::sleep(ms); }
inline uint32_t touchRead(uint8_t pin) { return pretend::touch[pin]; }
inline bool ledcAttach(uint8_t pin, uint32_t, uint8_t) { return pin == LED_BUILTIN; }
inline bool ledcOutputInvert(uint8_t, bool on) { return pretend::inverted = on; }
inline bool ledcWrite(uint8_t, uint32_t duty) { pretend::duty = duty; return true; }

struct {
  void begin(int) {}
  void setTxTimeoutMs(uint32_t) {}
  void println(const char *line) { pretend::said = line; }
} static Serial;

struct String : std::string {
  using std::string::string;
  String() {}
  String(const std::string &s) : std::string(s) {}
};
inline String operator+(const String &a, const String &b) { return String((const std::string &)a + (const std::string &)b); }
inline String operator+(const String &a, const char *b) { return String((const std::string &)a + b); }
inline String operator+(const char *a, const String &b) { return String(a + (const std::string &)b); }
template <class N> auto operator+(const String &a, N n) -> decltype(std::to_string(n), String()) { return a + String(std::to_string(n)); }
