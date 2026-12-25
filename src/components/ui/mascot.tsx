import book from "@/assets/mascot/book.webp";
import build from "@/assets/mascot/build.webp";
import cap from "@/assets/mascot/cap.webp";
import cards from "@/assets/mascot/cards.webp";
import chat from "@/assets/mascot/chat.webp";
import cheer from "@/assets/mascot/cheer.webp";
import fist from "@/assets/mascot/fist.webp";
import flag from "@/assets/mascot/flag.webp";
import a1 from "@/assets/mascot/level-a1.webp";
import a2 from "@/assets/mascot/level-a2.webp";
import b1 from "@/assets/mascot/level-b1.webp";
import b2 from "@/assets/mascot/level-b2.webp";
import c1 from "@/assets/mascot/level-c1.webp";
import ipa from "@/assets/mascot/level-ipa.webp";
import listen from "@/assets/mascot/listen.webp";
import puzzled from "@/assets/mascot/puzzled.webp";
import read from "@/assets/mascot/read.webp";
import wave from "@/assets/mascot/wave.webp";
import write from "@/assets/mascot/write.webp";
import type { Pose } from "@/lib/mascot";

const POSES: Record<Pose, typeof book> = {
  book, cheer, fist, wave, cards, chat, listen, build, read, write, flag, cap, puzzled,
  "level-a1": a1, "level-a2": a2, "level-b1": b1, "level-b2": b2, "level-c1": c1, "level-ipa": ipa,
};

/**
 * The buffalo calf, a decoration: the words beside it say everything. Its size comes from the class (a height, the width follows).
 * The calves of the levels wait until they are near: a page fetches the other pictures of every page it links to, the farm
 * those of the home page and of the courses.
 */
export function Mascot({ pose, className = "" }: { pose: Pose; className?: string }) {
  const img = POSES[pose];
  // a plain img: the static export has no image optimiser, and the files are already small
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={img.src} width={img.width} height={img.height} alt="" draggable={false} decoding="async" loading={pose.startsWith("level-") ? "lazy" : undefined} className={`w-auto max-w-none select-none ${className}`} />;
}
