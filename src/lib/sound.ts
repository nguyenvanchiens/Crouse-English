"use client";

import * as device from "./speech";
import type { Accent } from "./speech";

/*
 * The one place the quick practice and the full lesson make sound from: a recording, or the device's own voice. One at
 * a time: starting one stops the other, and leaving the page stops both. It wraps speech.ts, which the games use as it
 * is; components here take the functions of the same names from this file.
 */

/** A recording served by the site. */
export interface ClipFile {
  src: string;
  /** its size: a file cut short is not taken for the whole */
  bytes: number;
}

/** Tried twice, this long apart. */
const AGAIN_MS = 800;

interface Loaded {
  url: string | null;
  coming: Promise<string | null>;
}
const loaded = new Map<string, Loaded>();

async function fetchWhole({ src, bytes }: ClipFile): Promise<string | null> {
  for (let attempt = 0; attempt < 2; attempt++) {
    if (attempt > 0) await new Promise((done) => setTimeout(done, AGAIN_MS));
    try {
      const r = await fetch(src);
      const blob = r.ok ? await r.blob() : null;
      if (blob?.size === bytes) return URL.createObjectURL(blob);
    } catch {
      // no network: tried again
    }
  }
  return null;
}

/**
 * Fetches a recording whole and gives the address to play it from, for as long as the page is open; null when it cannot
 * be had. Played from its own address the browser would ask for it in pieces, which the service worker cannot keep.
 */
export function loadClip(file: ClipFile): Promise<string | null> {
  const known = loaded.get(file.src);
  if (known) return known.coming;
  const now: Loaded = { url: null, coming: Promise.resolve(null) };
  now.coming = fetchWhole(file).then((url) => {
    now.url = url;
    if (url === null) loaded.delete(file.src);
    return url;
  });
  loaded.set(file.src, now);
  return now.coming;
}

/** The address of a recording that is here already: one can be played straight from a tap. */
export const clipReady = (src: string): string | null => loaded.get(src)?.url ?? null;

export interface Play {
  /** seconds of the recording: a stretch of it; from its start, to its end */
  from?: number;
  to?: number;
  /** 1 is its own speed; the voice stays as high */
  rate?: number;
  onTime?: (t: number) => void;
  /** played to `to`, or to the very end */
  onEnd?: () => void;
  /** stopped before that, at `t`: by hand, by another sound, by a call, by leaving the page */
  onStop?: (t: number) => void;
}

/** One element for the whole visit: an iPhone lets it play by itself once a tap has started it. */
let element: HTMLAudioElement | null = null;
let playing: Play | null = null;

function player(): HTMLAudioElement {
  if (element) return element;
  const el = (element = new Audio());
  el.preload = "auto";
  // the browser tells of an end or a pause a little later: by then something else may be playing, which goes on
  el.addEventListener("ended", () => {
    if (el.ended) over(true);
  });
  // the phone takes the sound away: a call, headphones pulled out, another app
  el.addEventListener("pause", () => {
    if (el.paused && !el.ended) over(false);
  });
  el.addEventListener("error", () => over(false));
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) over(false);
  });
  return el;
}

/** What was playing is over: at its end, or before it. */
function over(atEnd: boolean) {
  const run = playing;
  if (!run || !element) return;
  playing = null;
  if (!element.paused) element.pause();
  if (atEnd) run.onEnd?.();
  else run.onStop?.(element.currentTime);
}

/** Watches the sound frame by frame: the browser's own "timeupdate" comes up to a quarter of a second late. */
function watch(run: Play) {
  if (playing !== run || !element) return;
  const t = element.currentTime;
  if (run.to !== undefined && t >= run.to) return over(true);
  run.onTime?.(t);
  requestAnimationFrame(() => watch(run));
}

/** Plays a loaded recording (see clipReady). Call it straight from a tap: a phone refuses anything later. */
export function playClip(url: string, play: Play) {
  stopSound();
  const el = player();
  const from = play.from ?? 0;
  if (el.src !== url) el.src = url;
  // a new file would go back to the default speed
  el.defaultPlaybackRate = el.playbackRate = play.rate ?? 1;
  playing = play;
  const begin = () => {
    if (playing === play && Math.abs(el.currentTime - from) > 0.02) el.currentTime = from;
  };
  if (el.readyState < 1) el.addEventListener("loadedmetadata", begin, { once: true });
  el.currentTime = from;
  el.play().catch(() => {
    if (playing === play) over(false);
  });
  requestAnimationFrame(() => watch(play));
}

/** Another speed for what is being played. */
export function setClipRate(rate: number) {
  if (playing && element) element.playbackRate = rate;
}

/** Stops whatever is being played or said. */
export function stopSound() {
  over(false);
  device.stopSpeaking();
}

// ---- the device's own voice, by the names of speech.ts ----

export const stopSpeaking = stopSound;

export function speak(text: string, options?: { rate?: number; accent?: Accent; onStart?: () => void; onEnd?: () => void }) {
  over(false);
  device.speak(text, options);
}

export function speakIfEnglish(text: string) {
  if (device.isEnglish(text)) speak(text);
}

/** One line of a conversation: the second person speaks in another of the device's voices, when it has more than one. */
export function speakLine(text: string, { second, ...options }: { second: boolean; rate: number; onStart: () => void; onEnd: () => void }) {
  const voices = second && device.canSpeak() ? window.speechSynthesis.getVoices() : [];
  const first = device.pickVoice(voices, "US", device.getVoicePrefs().US);
  const other = device.rankVoices(voices, "US").find((v) => v.voiceURI !== first?.voiceURI);
  if (!other) return speak(text, { ...options, accent: "US" });
  over(false);
  device.stopSpeaking();
  const said = new SpeechSynthesisUtterance(text);
  said.lang = other.lang;
  said.voice = other;
  said.rate = options.rate;
  said.onstart = options.onStart;
  said.onend = said.onerror = options.onEnd;
  window.speechSynthesis.speak(said);
}

/** Listens to the learner, with nothing playing: the microphone would hear it. */
export function listenOnce(options: Parameters<typeof device.listenOnce>[0]): () => void {
  stopSound();
  return device.listenOnce(options);
}
