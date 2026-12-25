// Each check watches what the light and foil actually did, not what the code says.
// say() reports what it saw, so a program that hasn't passed yet never gets silence.
const secs = ms => { const n = +(ms / 1000).toFixed(ms < 950 ? 2 : 1); return `${n} second${n === 1 ? '' : 's'}`; };

export const makeCheck = (kind, say) => ({ blink, heartbeat, touch })[kind](say);

// Blink and heartbeat are judged flash by flash: how long it was lit, then how long it was dark.
function flashes(say, judge) {
  let lit = false, start = 0, end = null, quiet = 0;
  return {
    led(on, t) {
      if (on === lit) return false;
      lit = on; quiet = 0;
      if (!on) { end = t; return false; }
      const flash = end === null ? null : { lit: end - start, dark: t - end };
      start = t;
      return flash ? judge(flash) : false;
    },
    tick({ on }) {                                  // every 50 ms, so 80 is four seconds with no change
      if (++quiet === 80) say(`The light is staying ${on ? 'on' : 'off'}.`);
      return false;
    },
  };
}

function blink(say) {
  let good = 0;
  return flashes(say, ({ lit, dark }) => {
    const every = lit + dark;
    good = every > 80 && every < 1250 ? good + 1 : 0;     // a second or less, plus room for slow sleeps
    if (good === 2) return true;
    if (!good) say(every > 80 ? `The light comes on every ${secs(every)}. You want 1 second or less.` : 'That is too fast to see, so it just looks dim. Slow it down a little.');
    return false;
  });
}

// Two quick flashes, then a rest, seen twice in a row.
function heartbeat(say) {
  const seen = []; let good = 0;
  return flashes(say, flash => {
    seen.push(flash); if (seen.length > 6) seen.shift();
    const gaps = seen.map(f => f.dark), min = Math.min(...gaps), max = Math.max(...gaps);
    if (max < min * 1.6) {
      good = 0;
      if (gaps.length > 2 || (gaps.length === 2 && min > 600)) say(`The dark gaps are ${max < min * 1.2 ? `all the same, ${secs(max)}` : `too alike: ${secs(min)} and ${secs(max)}`}. Make one short and one long.`);
      return false;
    }
    const rest = Math.sqrt(min * max);              // gaps longer than this are rests
    if (flash.dark < rest) return false;            // still inside a beat
    let n = 1; while (n < seen.length && seen.at(-1 - n).dark < rest) n++;
    const [a, b] = seen.slice(-2);
    const wrong = n !== 2 ? `${n} flash${n === 1 ? '' : 'es'}, then a rest. A heartbeat is 2.`
      : Math.max(a.lit, b.lit) > 650 ? `The flashes last up to ${secs(Math.max(a.lit, b.lit))}. Make them quicker.`
      : a.dark > 650 ? `The two flashes are ${secs(a.dark)} apart. Bring them closer together.`
      : a.dark < 40 ? 'The two flashes are so close together that they look like one.'
      : b.dark < 450 ? `The rest is only ${secs(b.dark)}. Let it last about a second.` : '';
    good = wrong ? 0 : good + 1;
    if (good === 2) return true;
    say(wrong || 'That looks like a heartbeat. Checking that it keeps going.');
    return false;
  });
}

// Light on during a hold, dark after letting go, twice in a row.
function touch(say) {
  let good = 0, phase = 'rest', hold = 0, lit = false, dropped = false, dark = null, glow = 0;
  return {
    led: () => false,
    tick({ held, heldFor, on }) {
      if (held) {
        if (phase !== 'held') {
          if (phase === 'let go' && dark !== null) good++;      // pressed again quickly, but it had gone dark
          phase = 'held'; lit = dropped = false; dark = null; say('You are holding the foil.');
        }
        hold = heldFor;
        if (on) lit = true; else if (lit) dropped = true;
        return good >= 2;
      }
      if (phase === 'held') {                                   // just let go
        phase = 'rest';
        if (hold < 450) say('That was a quick tap. Hold it for about a second.');
        else if (!lit && !on) { good = 0; say(`You held it for ${secs(hold)} and the light stayed off.`); }
        else if (dropped) { good = 0; say('The light went out while you were still holding the foil.'); }
        else { phase = 'let go'; say('You let go. Checking that the light stays off.'); }
      }
      if (on) {
        // A slow program gets 1.5 seconds to notice you let go. One stray tick is only the pin being set up.
        if (heldFor > 1500 || (dark !== null && ++glow > 1)) { good = 0; phase = 'rest'; say('The light was on with nobody touching the foil.'); }
        return false;
      }
      glow = 0; dark ??= heldFor;
      if (phase === 'let go' && heldFor - dark >= 700) {
        phase = 'rest';
        if (++good >= 2) return true;
        say('You held it, let go, and the light followed. 1 of 2.');
      }
      return false;
    },
  };
}
