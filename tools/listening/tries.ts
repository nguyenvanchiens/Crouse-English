import { mkdirSync, writeFileSync } from "node:fs";
import { IELTS_SAID } from "@/content/tries/ielts";
import { TOEIC_SAID } from "@/content/tries/toeic";

/* What is heard on the pages of TOEIC and IELTS, for tries.py: npx vite-node --config vitest.config.ts tools/listening/tries.ts */
mkdirSync("tools/listening/.work", { recursive: true });
writeFileSync("tools/listening/.work/tries.json", JSON.stringify({ ...TOEIC_SAID, ...IELTS_SAID }, null, 1));
