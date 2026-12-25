import type { Scene } from "./practice";

/* Whose voices a conversation has: said beside its button, and with its words, wherever it is heard. */

export const whoSays = ({ real, by }: Pick<Scene, "real" | "by">): string =>
  !real ? "Giọng máy" : by === "nasa" ? "Giọng người thật, trích từ NASA" : "Giọng người thật, trích từ VOA";

/** Where real people are taken from. */
export const takenFrom = ({ by }: Pick<Scene, "by">): string =>
  by === "nasa"
    ? "Trích từ podcast của NASA, cơ quan vũ trụ Mỹ: người trong ngành kể chuyện của mình."
    : "Trích từ Let’s Learn English của VOA Learning English, người Mỹ nói.";

/** Over the piece a session ends with: a conversation comes back, from that lesson; real people may be new, and it says where they are from. */
export const overPiece = ({ real, by }: Pick<Scene, "real" | "by">, lesson: string): string =>
  real ? `Người thật, trích từ ${by === "nasa" ? "NASA" : "VOA"}` : `Nghe lại · ${lesson}`;
