#pragma once
#include "Arduino.h"
#include <functional>
#include <vector>
constexpr int USB_VID = 0x2886, USB_PID = 0x0056, BLE_APPEARANCE_HID_GENERIC = 0x03C0;
struct BLEServer; struct BLEConnInfo {};
namespace pretend {
inline std::vector<std::pair<uint32_t, uint8_t>> sent;  // when, and which buttons were down
inline std::vector<uint8_t> buttons;                    // the list the phone reads when it pairs
inline std::function<void(BLEServer, const BLEConnInfo &)> joined;
inline std::function<void(BLEServer, const BLEConnInfo &, uint8_t)> left;
inline int advertising = 0, pairing = 0;
}
struct BTStatus { bool ok = true; explicit operator bool() const { return ok; } bool operator!() const { return !ok; } };
enum class BLEIOCapability { NoInputNoOutput };
struct BLESecurity { void setIOCapability(BLEIOCapability) {} void setAuthenticationMode(bool, bool, bool) {} BTStatus startSecurity(const BLEConnInfo &) { ++pretend::pairing; return {}; } };
struct BLECharacteristic { uint8_t value = 0; void setValue(const uint8_t *v, size_t) { value = *v; } BTStatus notify() { pretend::sent.push_back({millis(), value}); return {}; } };
struct BLEServer { template <class F> void onConnect(F f) { pretend::joined = f; } template <class F> void onDisconnect(F f) { pretend::left = f; } void start() {} };
struct BLEAdvertising { void setAppearance(int) {} void setScanResponse(bool) {} BTStatus start() { ++pretend::advertising; return {}; } };
struct BLEHIDDevice { BLEHIDDevice(BLEServer) {} void manufacturer(const char *) {} void pnp(int, int, int, int) {} void hidInfo(int, int) {} void setBatteryLevel(int) {}
  void reportMap(const uint8_t *m, size_t n) { pretend::buttons.assign(m, m + n); } BLECharacteristic inputReport(int) { return {}; } };
struct { BTStatus begin(const char *) { return {}; } BLESecurity getSecurity() { return {}; } BLEServer createServer() { return {}; } BLEAdvertising getAdvertising() { return {}; } void startAdvertising() { ++pretend::advertising; } } static BLE;
