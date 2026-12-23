import book from "@/assets/mascot/book.webp";
import cheer from "@/assets/mascot/cheer.webp";
import fist from "@/assets/mascot/fist.webp";
import wave from "@/assets/mascot/wave.webp";
import type { Pose } from "@/lib/mascot";

const POSES = { book, cheer, fist, wave };

/** The buffalo calf, a decoration: the words beside it say everything. Its size comes from the class (a height, the width follows). */
export function Mascot({ pose, className = "" }: { pose: Pose; className?: string }) {
  const img = POSES[pose];
  // a plain img: the static export has no image optimiser, and the files are already small
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={img.src} width={img.width} height={img.height} alt="" draggable={false} decoding="async" className={`w-auto max-w-none select-none ${className}`} />;
}
