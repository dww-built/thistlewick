export const LESSONS = [
  {
    id: 'blink', title: 'Make it blink', points: 75,
    say: 'Every hardware person alive started with this one. It looks like nothing. It proves the board, the code and you are all talking to each other.',
    goal: 'Press Run and watch the yellow light. Then find the two lines that decide how long it stays on and off.',
    win: 'That loop is running until you stop it. Boards don\'t get bored.',
    check: 'blink',
    code: `from machine import Pin
import time

led = Pin(21, Pin.OUT)

while True:
    led.value(0)    # 0 turns this light ON
    time.sleep(1)   # wait 1 second
    led.value(1)    # 1 turns it OFF
    time.sleep(1)
`,
    note: 'Yes, 0 is on and 1 is off. This board\'s light is wired backwards, and it catches everyone, including people who do this for a living.',
  },
  {
    id: 'heartbeat', title: 'Give it a heartbeat', points: 75,
    say: 'A plain blink looks like a smoke alarm. Two quick beats and a rest looks alive. Put that under a layer of fabric and people will stare.',
    goal: 'Edit the code so the light flashes twice quickly, then rests for about a second, over and over.',
    win: 'You just changed what a machine does by typing. That\'s the whole trick, honestly.',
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
    say: 'Clip a wire to kitchen foil and this board can feel a finger. It doesn\'t see "touched". It sees a number, and you decide which number counts.',
    goal: 'Press Run, then hold the foil and watch the numbers. Stop, set TRIGGER to a number in between, and run it again. The light should come on only while you touch.',
    win: 'Picking that number from real readings is called calibration. You\'ll redo it for every costume, because fabric and skin change it.',
    check: 'touch',
    code: `from machine import Pin, TouchPad
import time

led = Pin(21, Pin.OUT)
foil = TouchPad(Pin(1))   # the pad marked D0

TRIGGER = 99999           # wrong on purpose

while True:
    reading = foil.read()
    print(reading)
    if reading > TRIGGER:
        led.value(0)
    else:
        led.value(1)
    time.sleep(0.2)
`,
    note: 'Not touching gives one number, touching gives a bigger one. TRIGGER goes somewhere between them.',
  },
  {
    id: 'debug', title: 'Fix a broken one', points: 75, foil: true,
    say: 'AI writes code fast, and some of it is wrong. The people who are good at this are the ones who read the error instead of panicking.',
    goal: 'This should light up only while you touch the foil. It has two bugs. One gives an error with a line number. The other gives no error at all, it just does the wrong thing.',
    win: 'Two different kinds of bug, both yours. The silent kind is the one that eats afternoons.',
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
  ['Change the code by hand, 3 ways', 1000],
  ['Read real touch values, pick the trigger point', 1500],
  ['Prompt your own idea, improve it over 3 rounds', 2000],
  ['Find and fix a real bug, explain the cause', 1500],
  ['Build something wearable that runs on battery', 1500],
  ['Final: a different board, your idea, no help', 2000],
];
