import { Fragment } from "react";
import { sentencesOf } from "@/lib/home-text";

/** A line that breaks between its sentences where it takes two. */
export const Sentences = ({ text }: { text: string }) => (
  <span>
    {sentencesOf(text).map((sentence, i) => (
      <Fragment key={sentence}>
        {i > 0 && " "}
        <span className="inline-block">{sentence}</span>
      </Fragment>
    ))}
  </span>
);
