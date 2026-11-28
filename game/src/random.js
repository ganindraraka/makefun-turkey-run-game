// random.js — a small deterministic PRNG (mulberry32), so a seed fixes the whole run: the same
// ?seed=N always lays out the same obstacles and knives, which is what lets a screenshot be a
// real frame of a real game. createRandom returns a function in [0, 1).

export function createRandom(seed) {
  let state = seed >>> 0;
  return function random() {
    state = (state + 0x6d2b79f5) | 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
