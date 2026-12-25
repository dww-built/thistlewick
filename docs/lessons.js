export const LESSONS = [
  {
    id: 'blink', title: 'Make it blink', points: 75,
    say: 'Every hardware person alive started with this one. It looks like nothing. It proves the board, the code and you are all talking to each other.',
    goal: 'Press Run and watch the yellow light. Then change both sleep times so it blinks at least twice as fast, and run it again.',
    win: 'You just changed what a machine does by typing. That\'s the whole trick, honestly.',
    check: 'blink',
    code: `from machine import Pin
import time

# the light is on GPIO 21
led = Pin(21, Pin.OUT)

while True:
    # 0 turns this light ON
    led.value(0)
    # wait 1 second
    time.sleep(1)
    # 1 turns it OFF
    led.value(1)
    time.sleep(1)
`,
    note: 'Half a second is time.sleep(0.5). And yes, 0 is on and 1 is off. This light is "active low": it is wired to turn on when the pin is low. It catches everyone, including people who do this for a living.',
  },
  {
    id: 'heartbeat', title: 'Give it a heartbeat', points: 75,
    say: 'A plain blink looks like a smoke alarm. Two quick beats and a rest looks alive. Put that under a layer of fabric and people will stare.',
    goal: 'Edit the code so the light gives two quick flashes, less than half a second apart, then rests for about a second, over and over.',
    win: 'That loop is running until you stop it. Boards don\'t get bored.',
    check: 'heartbeat',
    code: `from machine import Pin
import time

led = Pin(21, Pin.OUT)

while True:
    led.value(0)
    time.sleep(1)
    led.value(1)
    time.sleep(1)
`,
    note: 'Try time.sleep(0.15) for a quick beat. You will need more lines inside the loop, and they must line up with the others. Copy and paste is allowed.',
  },
  {
    id: 'touch', title: 'Make it feel you', points: 75, foil: true,
    say: 'Clip a wire to kitchen foil and this board can feel a finger. It\'s called capacitive touch. It doesn\'t see "touched". It sees a number, and you decide which number counts.',
    goal: 'Press Run. Hold the foil, let go, and watch the numbers change. Stop, set TRIGGER to a number between the two, and run it again. Then hold for a second and let go, twice. The light should be on only while you touch.',
    win: 'Picking that number from real readings is called calibration. You\'ll redo it for every costume, because fabric and skin change it.',
    check: 'touch',
    code: `from machine import Pin, TouchPad
import time

led = Pin(21, Pin.OUT)
# GPIO 1, labelled D0
foil = TouchPad(Pin(1))

# wrong on purpose
TRIGGER = 99999

while True:
    reading = foil.read()
    print(reading)
    if reading > TRIGGER:
        led.value(0)
    else:
        led.value(1)
    time.sleep(0.2)
`,
    note: 'Not touching gives one number, touching gives a bigger one. TRIGGER is your threshold: it goes somewhere between them.',
  },
  {
    // The first bug has to stay on line 4, the same line as in the lesson before.
    id: 'debug', title: 'Fix a broken one', points: 75, foil: true,
    say: 'Code from an AI arrives fast, and some of it is wrong. The people who are good at this are the ones who read the error instead of panicking.',
    goal: 'This should light up only while you touch the foil. It has two bugs. One gives an error with a line number. The other gives no error at all, it just does the wrong thing. Fix both, then hold for a second and let go, twice.',
    win: 'Two different kinds of bug, both fixed by you. The silent kind is the one that eats afternoons. And on the older ESP32 the number drops when you touch it. On yours it rises. So always tell the AI which board you have.',
    check: 'touch',
    code: `from machine import Pin, TouchPad
import time

led = Pin(21, Pin.OUTPUT)
foil = TouchPad(Pin(1))

TRIGGER = 40000

while True:
    reading = foil.read()
    print(reading)
    if reading < TRIGGER:
        led.value(0)
    else:
        led.value(1)
    time.sleep(0.2)
`,
    note: 'First bug: compare the line in the error with the same line in the last lesson. Second bug: when is the light on, and when should it be?',
  },
];

export const QUESTS = [
  ['Try the demo, then run it on the real board', 500],
  ['Have an AI change the blink 3 ways, and check each one yourself', 1000],
  ['Read real touch values, pick the threshold', 1500],
  ['Prompt your own idea, improve it over 3 rounds', 2000],
  ['Find and fix a real bug, explain the cause', 1500],
  ['Build something wearable that runs off a USB power bank', 1500],
  ['Final: a different board, your idea, no person helping', 2000],
];
