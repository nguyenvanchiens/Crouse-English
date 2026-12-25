/** What a browser tells about the part of a page that is seen, and whether somebody is writing in it. */
interface Seen {
  /** the height of the page's window */
  page: number;
  /** how much of it is seen, and from where on */
  seen: number;
  top: number;
  /** over 1: made larger with two fingers */
  scale: number;
  writing: boolean;
}

/** A keyboard is higher than this, an address bar that comes and goes is lower. */
const KEYBOARD_PX = 120;

/** What a phone's keyboard leaves of a page that it lies over; null while there is none, or when the browser itself has made the page smaller. */
export const roomOver = ({ page, seen, top, scale, writing }: Seen): { height: number; top: number } | null =>
  writing && scale <= 1.05 && page - seen >= KEYBOARD_PX ? { height: Math.round(seen), top: Math.round(top) } : null;
