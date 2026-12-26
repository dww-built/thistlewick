// Everything the home page says about the four gadgets. `title` is the name each one reports over USB.
const joinWifi = name => [
  `On your phone, open the WiFi settings and join <b>${name}</b>. No password. If the phone says there's no internet, stay on it anyway.`,
  'A page opens by itself. If it doesn\'t, type <b>192.168.4.1</b> into your phone\'s browser.',
];
const notListed = ['Not in the phone\'s list?', 'Check that the little antenna is pressed on, and hold the phone close. Then press R and look again.'];

export const GADGETS = [
  {
    id: 'heartbeat', title: 'Heartbeat',
    say: 'The light beats like a heart. Touch the board and the heart races.',
    why: 'Nothing to set up, so start here.',
    steps: [
      'Find the small light next to the B button. That\'s the heart.',
      'Put a finger on <b>D0</b>, the top left gold pad. Keep it there and the heart speeds up.',
      'Let go. It needs about ten seconds to calm down.',
      'Unplug it and plug it into a phone charger. Still beating. The program lives on the board, not on your laptop.',
    ],
    help: [],
    put: 'Behind thin fabric it looks alive. A brooch, a bodice, a locket, or a doll that really shouldn\'t have a pulse.',
  },
  {
    id: 'phone_glow', title: 'Phone glow',
    say: 'The board feels a touch, and your phone turns into the light and the sound.',
    why: 'This board has no speaker and no color lights. Your phone has both.',
    steps: [
      ...joinWifi('Thistlewick Glow'),
      'Press <b>Start</b>, then pick a color and a sound.',
      'Touch <b>D0</b>. The whole screen lights up.',
    ],
    help: [
      notListed,
      ['No sound?', 'Turn silent mode off and the volume up.'],
      ['Phone keeps going dark?', 'Set it to the longest time. iPhone: Settings, Display & Brightness, Auto-Lock. Android: Settings, Display, Screen timeout.'],
    ],
    put: 'The phone goes under a tulle skirt or inside a paper lantern. The touch point goes where your hand is: a glove, a sleeve, a wand.',
  },
  {
    id: 'phone_remote', title: 'Phone remote',
    say: 'Your phone thinks this is a Bluetooth remote. Touch the board and the phone takes the photo.',
    why: 'So the whole outfit fits in the picture and nobody has to hold the phone.',
    steps: [
      'On your phone, open the Bluetooth settings and pick <b>Thistlewick Remote</b>. There\'s no code.',
      'Open the camera and prop the phone up.',
      'Tap <b>D0</b>. It takes the picture.',
      'Playing music instead? Hold <b>D0</b> for a second to pause it. Do it again to play.',
    ],
    help: [
      notListed,
      ['The volume changes, but no photo?', 'The camera has to be open. If it is, look in the camera app\'s settings for what the volume buttons do.'],
      ['Won\'t pair again after a wipe?', 'Tell the phone to forget Thistlewick Remote, then pair again.'],
    ],
    put: 'Foil inside a cuff, a lead up the sleeve, the board in a pocket. Press your cuff, get the photo.',
  },
  {
    id: 'secret_knock', title: 'Secret knock',
    say: 'It stays locked until somebody taps the right rhythm. Then it shows them your message.',
    why: 'The first rhythm is the one in the picture. Then you make up your own.',
    steps: [
      ...joinWifi('Thistlewick Knock'),
      'Tap <b>D0</b>: knock, knock-knock-knock, knock. It opens.',
      'Press <b>Change the message</b> and write yours. Then press <b>Record a new knock</b> and tap your own rhythm, twice.',
      'Press <b>Lock it again</b> and hand it to somebody.',
    ],
    help: [
      notListed,
      ['Won\'t open?', 'Quick blinks mean wrong rhythm. Fast or slow doesn\'t matter. The gaps between the taps do.'],
      ['Forgot your knock?', 'Tick "Wipe the board first" under "Something\'s not working" and install it again.'],
    ],
    put: 'A diary, a jewelry box, a prop spellbook, or the last clue in a treasure hunt.',
  },
];

// Quest 2. She ticks these off herself.
export const BUILDS = [
  { id: 'point', title: 'Give it a better touch point', text: 'Unplug it. Clip one end of a lead to D0 and the other end to foil, a spoon, a metal button or a brooch. Plug it back in without touching it. Now that\'s the button.' },
  { id: 'free', title: 'Cut it loose from the laptop', text: 'Plug it into a phone charger or a power bank. It starts by itself. Some power banks switch off because the board uses so little. Try another one.' },
  { id: 'hide', title: 'Hide it in something you\'d wear or use', text: 'Tape the clips down. Put two layers of felt between the board and you. Take it out before washing, and unplug it if it ever gets hot.' },
  { id: 'hand', title: 'Hand it to someone and say nothing', text: 'If they work it out, it\'s good. If they don\'t, change something and try again.' },
];
