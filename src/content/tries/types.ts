/** One question of the kind an exam asks, written for this site. */
export interface TryQuestion {
  id: string;
  /** what is heard, by its key in heard.json; its words are shown once it is answered */
  heard?: string;
  /** a drawing of the site (see content/pictures), and what it shows for who cannot see it */
  picture?: { of: string; alt: string };
  /** what is read before it */
  text?: string;
  prompt: string;
  options: string[];
  /** the options are only heard, as in the exam: until it is answered they are letters */
  spoken?: true;
  answer: number;
  why: string;
}
export interface TryPart {
  id: string;
  /** "Part 1" */
  name: string;
  title: string;
  /** "6 câu" */
  size: string;
  about: string;
  tip: string;
  /** lessons of the site that train it */
  train: { href: string; label: string }[];
  questions: TryQuestion[];
}
/** What is said: who says it (a voice of tools/listening) and the words. */
export type Said = readonly [voice: string, text: string][];
