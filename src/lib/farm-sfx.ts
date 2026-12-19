"use client";

/**
 * The farm's sounds, made on the spot with the Web Audio API (no sound files): a pop for a harvest, a coin for
 * a sale, a chime for a right answer. Quiet by design, and off with one tap; the choice is kept on the device.
 */
import { useSyncExternalStore } from "react";

export type Sound = "pop" | "coin" | "plant" | "water" | "right" | "wrong" | "level" | "quest" | "tap" | "splash" | "bite" | "buy" | "chop" | "timber";

const KEY = "ce:farm:sound";
const VOLUME = 0.16;
let ctx: AudioContext | null = null;
let muted: boolean | null = null;
const listeners = new Set<() => void>();

function isMuted(): boolean {
  if (muted === null) {
    try {
      muted = window.localStorage.getItem(KEY) === "off";
    } catch {
      muted = false;
    }
  }
  return muted;
}

export function setMuted(off: boolean) {
  muted = off;
  try {
    window.localStorage.setItem(KEY, off ? "off" : "on");
  } catch {
    // kept for this visit only
  }
  listeners.forEach((l) => l());
  if (off) stopMusic();
  else play("tap");
}

export function useSoundOn(): boolean {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => !isMuted(),
    () => false,
  );
}

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

/** one note: a wave from one pitch to another, with a quick attack and a decay */
function tone(a: AudioContext, at: number, type: OscillatorType, from: number, to: number, dur: number, vol = 1) {
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(from, at);
  o.frequency.exponentialRampToValueAtTime(Math.max(1, to), at + dur);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(VOLUME * vol, at + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g).connect(a.destination);
  o.start(at);
  o.stop(at + dur + 0.02);
}

/** a burst of filtered noise: water, a splash */
function noise(a: AudioContext, at: number, dur: number, freq: number, vol = 1) {
  const buf = a.createBuffer(1, Math.ceil(a.sampleRate * dur), a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = a.createBufferSource();
  src.buffer = buf;
  const f = a.createBiquadFilter();
  f.type = "bandpass";
  f.frequency.value = freq;
  f.Q.value = 0.8;
  const g = a.createGain();
  g.gain.value = VOLUME * vol;
  src.connect(f).connect(g).connect(a.destination);
  src.start(at);
}

export function play(sound: Sound) {
  if (isMuted()) return;
  const a = audio();
  if (!a) return;
  const t = a.currentTime + 0.005;
  switch (sound) {
    case "pop":
      tone(a, t, "sine", 520, 980, 0.09);
      tone(a, t + 0.06, "triangle", 880, 1320, 0.08, 0.6);
      break;
    case "coin":
      tone(a, t, "square", 988, 988, 0.07, 0.45);
      tone(a, t + 0.07, "square", 1319, 1319, 0.22, 0.45);
      break;
    case "buy":
      tone(a, t, "triangle", 660, 660, 0.08);
      tone(a, t + 0.08, "triangle", 990, 990, 0.16);
      break;
    case "plant":
      tone(a, t, "sine", 180, 70, 0.14, 1.2);
      noise(a, t, 0.06, 600, 0.5);
      break;
    case "water":
      noise(a, t, 0.28, 1400, 0.9);
      tone(a, t + 0.05, "sine", 900, 1500, 0.06, 0.3);
      break;
    case "right":
      [523, 659, 784].forEach((f, k) => tone(a, t + k * 0.07, "triangle", f, f, 0.14, 0.9));
      break;
    case "wrong":
      tone(a, t, "square", 233, 196, 0.16, 0.35);
      break;
    case "level":
      [523, 659, 784, 1047, 1319].forEach((f, k) => tone(a, t + k * 0.09, "triangle", f, f, 0.22, 0.9));
      tone(a, t + 0.45, "sine", 2093, 2093, 0.4, 0.3);
      break;
    case "quest":
      tone(a, t, "sine", 1175, 1175, 0.14, 0.8);
      tone(a, t + 0.1, "sine", 1568, 1568, 0.3, 0.8);
      break;
    case "tap":
      tone(a, t, "sine", 1400, 1100, 0.04, 0.4);
      break;
    case "splash":
      noise(a, t, 0.35, 800, 1);
      tone(a, t, "sine", 300, 900, 0.12, 0.5);
      break;
    case "chop":
      // a dull knock of the axe on wood, with a scrape of leaves
      tone(a, t, "triangle", 260, 110, 0.07, 1.1);
      noise(a, t, 0.08, 1800, 0.5);
      break;
    case "timber":
      // the last chop, then the tree's creak and its fall into the grass
      tone(a, t, "triangle", 260, 110, 0.07, 1.1);
      tone(a, t + 0.12, "sawtooth", 140, 90, 0.35, 0.25);
      noise(a, t + 0.45, 0.4, 500, 1);
      break;
    case "bite":
      tone(a, t, "sine", 700, 1400, 0.05, 0.6);
      tone(a, t + 0.08, "sine", 700, 1400, 0.05, 0.6);
      break;
  }
}

/* ---- music: a soft lo-fi loop made on the spot, brighter by day and slower by night */

export type Mood = "day" | "night";

/** chords as MIDI notes; a bar each */
const CHORDS: Record<Mood, number[][]> = {
  day: [
    [48, 55, 59, 64], // Cmaj7
    [45, 52, 55, 60], // Am7
    [41, 48, 52, 57], // Fmaj7
    [43, 50, 53, 59], // G7
  ],
  night: [
    [45, 52, 55, 60], // Am7
    [41, 48, 52, 57], // Fmaj7
    [48, 55, 59, 64], // Cmaj7
    [40, 47, 50, 55], // Em7
  ],
};
/** the tune's notes: a pentatonic scale over two octaves, so any of them sounds right over any chord */
const SCALE = [72, 74, 76, 79, 81, 84, 86, 88];
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

interface Band { gain: GainNode; delay: DelayNode; timer: number; mood: Mood; next: number; step: number }
let band: Band | null = null;

/** Starts the music (or changes its mood); nothing while the sound is off. Needs a user's tap first, like all audio. */
export function startMusic(mood: Mood) {
  if (isMuted()) return;
  const a = audio();
  if (!a) return;
  if (band) {
    band.mood = mood;
    return;
  }
  const gain = a.createGain();
  gain.gain.setValueAtTime(0.0001, a.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.055, a.currentTime + 3);
  const lowpass = a.createBiquadFilter();
  lowpass.type = "lowpass";
  lowpass.frequency.value = 2200;
  gain.connect(lowpass).connect(a.destination);
  // an echo for the plucks
  const delay = a.createDelay(1);
  delay.delayTime.value = 0.375;
  const feedback = a.createGain();
  feedback.gain.value = 0.32;
  delay.connect(feedback).connect(delay);
  delay.connect(gain);
  const b: Band = { gain, delay, timer: 0, mood, next: a.currentTime + 0.1, step: 0 };
  // a look-ahead scheduler: every 100 ms, book the notes of the next half second
  b.timer = window.setInterval(() => {
    const beat = b.mood === "day" ? 60 / 84 : 60 / 66;
    while (b.next < a.currentTime + 0.5) {
      const t = b.next;
      const bar = Math.floor(b.step / 8) % 4;
      const chord = CHORDS[b.mood][bar];
      const inBar = b.step % 8;
      // the pad: the chord held through the bar
      if (inBar === 0)
        chord.forEach((n, k) => {
          const o = a.createOscillator();
          const g = a.createGain();
          o.type = k === 0 ? "sine" : "triangle";
          o.frequency.value = hz(n);
          o.detune.value = (k - 1.5) * 4;
          g.gain.setValueAtTime(0.0001, t);
          g.gain.exponentialRampToValueAtTime(k === 0 ? 0.5 : 0.18, t + 0.6);
          g.gain.exponentialRampToValueAtTime(0.0001, t + beat * 4.2);
          o.connect(g).connect(gain);
          o.start(t);
          o.stop(t + beat * 4.3);
        });
      // the tune: a pluck on some half beats, more of them by day
      if (Math.random() < (b.mood === "day" ? 0.42 : 0.26) && inBar !== 7) {
        const n = SCALE[Math.floor(Math.random() * SCALE.length)] - (b.mood === "night" ? 12 : 0);
        const o = a.createOscillator();
        const g = a.createGain();
        o.type = "sine";
        o.frequency.value = hz(n);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.32, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
        o.connect(g);
        g.connect(gain);
        g.connect(delay);
        o.start(t);
        o.stop(t + 0.75);
      }
      // a soft shaker on the off beats by day
      if (b.mood === "day" && inBar % 2 === 1) {
        const len = Math.ceil(a.sampleRate * 0.05);
        const buf = a.createBuffer(1, len, a.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2;
        const src = a.createBufferSource();
        src.buffer = buf;
        const hp = a.createBiquadFilter();
        hp.type = "highpass";
        hp.frequency.value = 6000;
        const g = a.createGain();
        g.gain.value = 0.12;
        src.connect(hp).connect(g).connect(gain);
        src.start(t);
      }
      b.next += beat / 2;
      b.step++;
    }
  }, 100);
  band = b;
}

/** Fades the music out. */
export function stopMusic() {
  if (!band || !ctx) return;
  const b = band;
  band = null;
  const t = ctx.currentTime;
  b.gain.gain.cancelScheduledValues(t);
  b.gain.gain.setValueAtTime(Math.max(0.0001, b.gain.gain.value), t);
  b.gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
  window.clearInterval(b.timer);
  window.setTimeout(() => b.gain.disconnect(), 1500);
}
