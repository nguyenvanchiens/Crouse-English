/** A text in pieces, every second one a sound or a word as it is spoken, "/ɪd/", which a line must not cut at its slash. */
export const soundPieces = (text: string): string[] => text.split(/(\/[^\s/]+\/)/);
