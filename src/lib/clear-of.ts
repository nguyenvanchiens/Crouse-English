/** Kept free above and below what is shown. */
const AIR = 12;

/**
 * How far to scroll the page so that a box stands in sight between the header, which ends at `from`, and a panel that
 * came up as far as `to`; its top goes before its bottom where there is not room for both.
 */
export function scrollToClear(box: { top: number; bottom: number }, from: number, to: number): number {
  const top = box.top - (from + AIR);
  const bottom = box.bottom - (to - AIR);
  return top < 0 ? top : Math.min(top, Math.max(0, bottom));
}
