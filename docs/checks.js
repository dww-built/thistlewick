// Each check watches what the light and foil actually did, not what the code says.
export function makeCheck(kind) {
  if (kind === 'blink') {
    let ons = 0;
    return { led: on => { if (on) ons++; return ons >= 3; }, tick: () => false };
  }
  if (kind === 'heartbeat') {
    // Two starts close together, then a longer rest, seen twice in a row.
    const starts = []; let lastOff = null, rest = 0;
    const gaps = [];
    return {
      led(on, t) {
        if (!on) { lastOff = t; return false; }
        if (starts.length) gaps.push({ beat: t - starts.at(-1), rest: t - lastOff });
        starts.push(t);
        const g = gaps.slice(-4);
        if (g.length < 4) return false;
        const quick = x => x.beat < 650, long = x => x.rest >= 600;
        return (quick(g[0]) && long(g[1]) && quick(g[2]) && long(g[3])) ||
               (long(g[0]) && quick(g[1]) && long(g[2]) && quick(g[3]));
      },
      tick: () => false,
    };
  }
  // touch: light on during a touch, off after letting go, twice.
  let good = 0, phase = 'rest', litRight = false;
  return {
    led: () => false,
    tick({ held, heldFor, on }) {
      if (heldFor < 450) return false;
      if (held && phase === 'rest') { phase = 'held'; litRight = on; }
      else if (!held && phase === 'held') {
        phase = 'rest';
        good = litRight && !on ? good + 1 : 0;
      }
      return good >= 2;
    },
  };
}
