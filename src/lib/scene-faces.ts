/*
 * The names of who is talking, on the drawing of a conversation: each under its face, all of them whole and side by
 * side, on the narrowest phone too. Where the faces are: content/pictures/cast.json.
 */

export interface Face {
  who: string;
  /** the middle of the face, in % of the drawing's width */
  at: number;
  /** how far down it is, in % of the height; none for who is not seen */
  high?: number;
  /** only heard, on the telephone: the name stands where there is nobody */
  phone?: boolean;
}

/** The narrowest a drawing gets, in a window 320 px wide. */
const NARROWEST_PX = 283;
/** What a name takes at most: its letters, and around them its dot, its edge and the way to the next one. */
const widthOf = ({ who, phone }: Face) => 7.6 * who.length + 11 + 40 + (phone ? 18 : 0);

/** The stretch of the width, in %, that each name may move in. Two names part in the middle between their faces, or where both have room. */
export function nameRooms(faces: readonly Face[]): { from: number; to: number }[] {
  const needs = faces.map((f) => (100 * widthOf(f)) / NARROWEST_PX);
  let from = 0;
  return faces.map((face, i) => {
    const next = faces.at(i + 1);
    const others = needs.slice(i + 1).reduce((sum, n) => sum + n, 0);
    const to = next ? Math.min(Math.max((face.at + next.at) / 2, from + needs[i]), 100 - others) : 100;
    const room = { from, to };
    from = to;
    return room;
  });
}

/** How far down the faces of a drawing are, in % of its height: half way between the highest and the lowest. */
export function faceLevel(faces: readonly Face[]): number {
  const seen = faces.flatMap((f) => f.high ?? []);
  return seen.length > 0 ? (Math.min(...seen) + Math.max(...seen)) / 2 : 33;
}

/** The letter in a person's circle, where there is no drawing: of the name, not of the title before it ("Ms. Weaver"). */
export const initialOf = (name: string): string => name.replace(/^\p{L}+\.\s+/u, "").charAt(0);
