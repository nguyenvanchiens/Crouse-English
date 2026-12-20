/**
 * The phone's notch and home bar, in CSS pixels, read from the browser (env(safe-area-inset-*)), for what is drawn
 * on a canvas and so cannot be placed by CSS. All four are 0 on a screen without them, and on a page that does not
 * run edge to edge.
 */
export type Insets = { top: number; right: number; bottom: number; left: number };

let probe: HTMLDivElement | null = null;
/** read once, again only after the screen turns or changes size: cheap enough to ask every frame */
let known: Insets | null = null;

export function safeInsets(): Insets {
  if (typeof document === "undefined") return { top: 0, right: 0, bottom: 0, left: 0 };
  if (known) return known;
  if (!probe || !probe.isConnected) {
    probe = document.createElement("div");
    probe.setAttribute("aria-hidden", "true");
    probe.style.cssText =
      "position:fixed;visibility:hidden;pointer-events:none;top:0;left:0;width:0;height:0;" +
      "padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)";
    document.body.appendChild(probe);
  }
  window.addEventListener("resize", () => (known = null), { once: true });
  const s = getComputedStyle(probe);
  return (known = { top: parseFloat(s.paddingTop) || 0, right: parseFloat(s.paddingRight) || 0, bottom: parseFloat(s.paddingBottom) || 0, left: parseFloat(s.paddingLeft) || 0 });
}
