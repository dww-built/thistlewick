#pragma once
#include "Arduino.h"
#include <map>
namespace pretend { inline std::map<std::string, std::string> flash; }  // survives a pretend restart
struct Preferences {
  bool begin(const char *) { return true; }
  size_t getBytesLength(const char *k) { return pretend::flash.count(k) ? pretend::flash[k].size() : 0; }
  size_t getBytes(const char *k, void *to, size_t n) { memcpy(to, pretend::flash[k].data(), n); return n; }
  size_t putBytes(const char *k, const void *from, size_t n) { pretend::flash[k].assign((const char *)from, n); return n; }
  String getString(const char *k, const char *other) { return pretend::flash.count(k) ? String(pretend::flash[k]) : String(other); }
  size_t putString(const char *k, const String &v) { pretend::flash[k] = v; return v.size(); }
};
