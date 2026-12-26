// Phone remote: a Bluetooth button for a phone.
// Quick touch: volume up. When the camera is open, that takes a photo.
// Long touch: play or pause music.
#include <BLE.h>
#include <Board.h>
#include <hid/HIDTypes.h>

const uint32_t kLong = 600;  // milliseconds

// The buttons this remote has, one bit each, in the order of the list below.
const uint8_t kVolumeUp = 1 << 0, kPlayPause = 1 << 3;

// The phone reads this once, when it pairs. It is the standard way to say "I am a media remote with six buttons".
const uint8_t kButtons[] = {
  USAGE_PAGE(1),      0x0C,
  USAGE(1),           0x01,
  COLLECTION(1),      0x01,
  REPORT_ID(1),       0x01,
  LOGICAL_MINIMUM(1), 0x00,
  LOGICAL_MAXIMUM(1), 0x01,
  REPORT_SIZE(1),     0x01,
  REPORT_COUNT(1),    0x06,
  USAGE(1),           0xE9,  // volume up
  USAGE(1),           0xEA,  // volume down
  USAGE(1),           0xE2,  // mute
  USAGE(1),           0xCD,  // play or pause
  USAGE(1),           0xB5,  // next song
  USAGE(1),           0xB6,  // last song
  HIDINPUT(1),        0x02,
  REPORT_SIZE(1),     0x02,  // two unused bits fill up the byte
  REPORT_COUNT(1),    0x01,
  HIDINPUT(1),        0x01,
  END_COLLECTION(0),
};

BLECharacteristic remote;
volatile bool phoneHere = false;

void press(uint8_t button) {
  const uint8_t none = 0;
  remote.setValue(&button, 1);
  remote.notify();
  delay(50);  // about as long as a thumb presses
  remote.setValue(&none, 1);
  remote.notify();
  board::flash();
}

void setup() {
  board::begin("Phone remote");
  if (!BLE.begin("Thistlewick Remote")) board::giveUp();

  // Pair without a code, and remember the phone after the power goes off.
  BLESecurity security = BLE.getSecurity();
  security.setIOCapability(BLEIOCapability::NoInputNoOutput);
  security.setAuthenticationMode(true, false, true);

  BLEServer server = BLE.createServer();
  server.onConnect([](BLEServer, const BLEConnInfo &phone) {
    phoneHere = true;
    BLE.getSecurity().startSecurity(phone);  // ask the phone to pair
  });
  server.onDisconnect([](BLEServer, const BLEConnInfo &, uint8_t) {
    phoneHere = false;
    BLE.startAdvertising();
  });

  BLEHIDDevice hid(server);
  hid.manufacturer("Thistlewick");
  hid.pnp(0x02, USB_VID, USB_PID, 0x0100);
  hid.hidInfo(0x00, 0x01);
  hid.reportMap(kButtons, sizeof(kButtons));
  hid.setBatteryLevel(100);
  remote = hid.inputReport(1);
  server.start();

  BLEAdvertising advertising = BLE.getAdvertising();
  advertising.setAppearance(BLE_APPEARANCE_HID_GENERIC);
  advertising.setScanResponse(true);
  if (!advertising.start()) board::giveUp();
}

void loop() {
  static uint32_t seen = 0, startedAt = 0;
  static bool deciding = false;  // a touch has started, and it could still be short or long
  board::update();
  const uint32_t now = millis();

  if (board::touches() != seen) {
    seen = board::touches();
    startedAt = now;
    deciding = true;
  }
  if (deciding && !board::touched()) {
    deciding = false;
    press(kVolumeUp);
  } else if (deciding && now - startedAt >= kLong) {
    deciding = false;
    press(kPlayPause);
  }

  board::waitingLight(phoneHere);
  delay(2);
}
