#pragma once
#include <string>
namespace pretend { inline int phones = 0; inline std::string wifiName; }
struct { struct {
  bool begin() { return true; }
  bool create(const char *name) { pretend::wifiName = name; return true; }
  bool enableDhcpCaptivePortal() { return true; }
  int stationCount() { return pretend::phones; }
} AP; } static WiFi;
