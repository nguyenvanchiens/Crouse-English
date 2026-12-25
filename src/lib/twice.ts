/** Two taps closer than this are one double tap: the second is not meant for what the first has just brought. */
export const TWICE_MS = 450;

/** For the tap on a way out, onto another page: the second of a double tap does nothing there, however late a busy phone hands it on. */
export function dropSecondTap(first: number) {
  const drop = (e: MouseEvent) => {
    if (e.timeStamp <= first || e.timeStamp - first >= TWICE_MS) return;
    e.preventDefault();
    e.stopPropagation();
  };
  window.addEventListener("click", drop, true);
  setTimeout(() => window.removeEventListener("click", drop, true), 3000);
}
