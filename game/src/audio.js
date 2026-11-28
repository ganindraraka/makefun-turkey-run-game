// audio.js — Turkey Run's sound, made with the Web Audio API so the game ships no audio files:
// every effect is a short synthesis (an oscillator or a burst of noise through a gain envelope).
//
// The context is created lazily on the first user gesture (browsers refuse to start audio before
// one, and a headless screenshot never makes a sound). Every call is guarded, so the game runs
// silently wherever audio is unavailable and nothing throws.

/** One shared AudioContext, or null when the browser never lets us have one. */
let context = null;

function ctx() {
  if (context === null) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    try {
      context = new Ctor();
    } catch {
      return null;
    }
  }
  return context;
}

/** A tone: `type` waveform, f0->f1 over `dur` seconds, `gain` peak. */
function tone(type, f0, f1, dur, gain) {
  const audio = ctx();
  if (!audio) return;
  const now = audio.currentTime;
  const osc = audio.createOscillator();
  const amp = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f0, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, f1), now + dur);
  amp.gain.setValueAtTime(0.0001, now);
  amp.gain.exponentialRampToValueAtTime(gain, now + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  osc.connect(amp).connect(audio.destination);
  osc.start(now);
  osc.stop(now + dur + 0.02);
}

/** A filtered noise burst, for thuds and rustles. */
function noise(dur, gain, cutoff) {
  const audio = ctx();
  if (!audio) return;
  const now = audio.currentTime;
  const frames = Math.max(1, Math.floor(audio.sampleRate * dur));
  const buffer = audio.createBuffer(1, frames, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
  const src = audio.createBufferSource();
  src.buffer = buffer;
  const filter = audio.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = cutoff;
  const amp = audio.createGain();
  amp.gain.setValueAtTime(gain, now);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  src.connect(filter).connect(amp).connect(audio.destination);
  src.start(now);
}

/** The game's sound board; each call is safe before any gesture (it simply does nothing). */
export const SFX = {
  jump() {
    tone('square', 340, 720, 0.16, 0.16);
  },
  land() {
    noise(0.08, 0.12, 900);
  },
  corn() {
    tone('triangle', 880, 1320, 0.12, 0.18);
  },
  water() {
    tone('sine', 520, 180, 0.22, 0.16);
  },
  hit() {
    noise(0.22, 0.28, 500);
    tone('sawtooth', 200, 60, 0.28, 0.18);
  },
  knife() {
    noise(0.06, 0.08, 2600);
  },
  start() {
    tone('square', 520, 780, 0.1, 0.16);
    setTimeout(() => tone('square', 780, 1040, 0.12, 0.16), 90);
  },
  over() {
    tone('sawtooth', 420, 90, 0.6, 0.2);
  },
  escape() {
    tone('triangle', 660, 990, 0.14, 0.18);
    setTimeout(() => tone('triangle', 990, 1320, 0.18, 0.18), 130);
  },
};

/** Some browsers suspend the context until a gesture; wake it on demand. */
export function resumeAudio() {
  const audio = ctx();
  if (audio && audio.state === 'suspended') audio.resume().catch(() => {});
}
