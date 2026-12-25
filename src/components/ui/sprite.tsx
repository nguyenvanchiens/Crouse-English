import type { Sprite } from "@/content/pictures";

/** One small drawing of a picture that holds many, square, a decoration: its size comes from the class. */
export function SpriteView({ of: { src, cols, rows, at }, className = "" }: { of: Sprite; className?: string }) {
  const along = (n: number, of: number) => (of > 1 ? `${(100 * n) / (of - 1)}%` : "0%");
  return (
    <span
      aria-hidden
      className={`block aspect-square bg-no-repeat ${className}`}
      style={{ backgroundImage: `url(${src})`, backgroundSize: `${100 * cols}% ${100 * rows}%`, backgroundPosition: `${along(at % cols, cols)} ${along(Math.floor(at / cols), rows)}` }}
    />
  );
}
