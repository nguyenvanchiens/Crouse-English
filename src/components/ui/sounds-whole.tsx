import { Fragment } from "react";
import { soundPieces } from "@/lib/sound-pieces";

/** A text, the sounds in it ("/ɪd/") whole on one line each. */
export const SoundsWhole = ({ children }: { children: string }) => (
  <>{soundPieces(children).map((x, i) => (i % 2 ? <span key={i} className="whitespace-nowrap">{x}</span> : <Fragment key={i}>{x}</Fragment>))}</>
);
