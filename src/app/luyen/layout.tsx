import type { ReactNode } from "react";

/** The quick practice: the whole screen, without the site's header, footer and tab bar. */
export default function PracticeLayout({ children }: { children: ReactNode }) {
  return <div className="flex min-h-full flex-1 flex-col">{children}</div>;
}
