import { GAMES } from "./game-pages";

/** Where a page keeps the browser's offer to install until watchInstall() is there to take it. */
export interface EarlyOffer { earlyOffer?: Event }

/**
 * Runs while the page is read: on a slow phone the offer comes before the page is alive. The browser's own banner would
 * cover the buttons of a lesson and is held back; over a game it is left to the browser.
 */
export const EARLY_OFFER = `addEventListener("beforeinstallprompt",function(e){if(location.pathname.indexOf("${GAMES}"))e.preventDefault();window.earlyOffer=e})`;
