// The two things every gadget uses: the small light on the board, and the touch pins.
#pragma once
#include <Arduino.h>

namespace board {
constexpr int kPins = 9;  // D0 to D5, then D8 to D10. All nine can feel a touch.

void begin(const char *gadget);  // call once, first thing in setup()
void update();                   // call every time round loop()

void light(float brightness);   // 0 is off, 1 is full
void flash();                   // one bright blink that fades out on top of light()
void waitingLight(bool phone);  // slow breathing while it waits for a phone, faint and steady once it has one
[[noreturn]] void giveUp();     // blinks fast forever: something inside failed, press R

bool touched();             // is anything touched right now?
bool touched(int pin);      // is this one? 0 is D0, 5 is D5, 6 is D8, 8 is D10
uint32_t touches();         // how many touches so far, on all pins together
uint32_t touches(int pin);  // and on one pin
}  // namespace board
