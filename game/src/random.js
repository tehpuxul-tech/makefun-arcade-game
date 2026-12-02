// Ojek Kilat — a small seeded random generator (mulberry32) plus helpers.
// Every random choice in the game goes through one of these, so a fixed
// seed replays the same street exactly: screenshots and the bot test are
// deterministic.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pick one entry from a weighted table: [{ weight, value }, ...].
export function pickWeighted(rng, table) {
  let total = 0;
  for (const entry of table) total += entry.weight;
  let roll = rng() * total;
  for (const entry of table) {
    roll -= entry.weight;
    if (roll <= 0) return entry.value;
  }
  return table[table.length - 1].value;
}

// A random integer in [min, max].
export function intBetween(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

// A random float in [min, max).
export function floatBetween(rng, min, max) {
  return min + rng() * (max - min);
}

// Shuffle a copy of an array (Fisher-Yates) with the seeded generator.
export function shuffle(rng, array) {
  const out = array.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}
