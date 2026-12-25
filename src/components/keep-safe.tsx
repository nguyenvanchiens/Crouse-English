"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { watchInstall } from "@/lib/install-prompt";
import { askToKeep, thingsFinished } from "@/lib/keep-data";
import { useProgress } from "@/lib/progress";

/** Shows nothing, on any page: keeps the browser's offer to install for the pages that make use of it, and asks the browser not to clear what was learnt. */
export function KeepSafe() {
  const path = usePathname();
  const finished = thingsFinished(useProgress().state);
  useEffect(watchInstall, []);
  useEffect(() => void askToKeep(finished, path), [finished, path]);
  return null;
}
