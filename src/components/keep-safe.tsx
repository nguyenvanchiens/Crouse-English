"use client";

import { useEffect } from "react";
import { watchInstall } from "@/lib/install-prompt";

/** Shows nothing, on any page: keeps the browser's offer to install for the pages that make use of it. */
export function KeepSafe() {
  useEffect(watchInstall, []);
  return null;
}
