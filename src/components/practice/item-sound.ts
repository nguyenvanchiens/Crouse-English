import { itemAudio, itemVoice, type Cut, type Item } from "@/lib/practice";
import { clipReady, loadClip, playClip, speak } from "@/lib/sound";

/** Slower, for who asks: the recording, and the device's voice. */
const SLOW = { clip: 0.75, voice: 0.5 } as const;

/** Plays a stretch of a recording if it is here; else asks for it, and plays it when it comes. False when it is not here. */
export function playCut(cut: Cut, slow = false, onEnd?: () => void): boolean {
  const play = (url: string) => playClip(url, { from: cut.from, to: cut.to, rate: slow ? SLOW.clip : 1, onEnd });
  const url = clipReady(cut.src);
  if (url) play(url);
  return url !== null;
}

/** Counts what was asked to be heard: a recording that comes in late is played only if nothing was asked for since. */
let asked = 0;
/** What is still on its way is not played any more: the learner cannot listen now, or has left. */
export const forgetSound = () => void asked++;

/**
 * Says what a question is heard as, straight from a tap: its recording, or the device's voice while that is not here.
 * False when it is not heard, or nothing here can say it. Called for every question that opens: the one before it is over.
 */
export function sayItem(item: Item, { tts, british, slow = false }: { tts: boolean; british: boolean; slow?: boolean }): boolean {
  const now = ++asked;
  const text = itemAudio(item);
  if (text === null) return false;
  const cut = item.kind === "exercise" ? item.sound : undefined;
  if (cut && playCut(cut, slow)) return true;
  if (tts) speak(text, { accent: itemVoice(item, british), ...(slow ? { rate: SLOW.voice } : {}) });
  else if (cut) void loadClip(cut).then((url) => url && now === asked && playCut(cut, slow));
  return tts;
}
