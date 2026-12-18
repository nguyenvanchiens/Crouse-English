import type { Metadata } from "next";
import { FarmGame, type QuizWord } from "@/components/farm/farm-game";
import type { Level } from "@/content/types";
import { GAME_LEVELS, loadGameData } from "@/lib/game-data";

export const metadata: Metadata = {
  title: "Nông trại Từ Vựng | Crouse English",
  description: "Học tiếng Anh để kiếm xu, trồng cây, nuôi con và giao đơn hàng viết bằng tiếng Anh. Mỗi lần tưới cây là một từ vựng đúng cấp của bạn.",
};

/** words a level's watering questions draw from: single words with a short meaning, each meaning once */
const QUIZ_WORDS = 120;

export default async function FarmPage() {
  const words: Partial<Record<Level, QuizWord[]>> = {};
  for (const level of GAME_LEVELS) {
    const seen = new Set<string>();
    const pool = (await loadGameData(level)).words.filter((w) => {
      const m = w.meaning.trim();
      if (w.word.includes(" ") || m.length > 40 || seen.has(m)) return false;
      seen.add(m);
      return true;
    });
    // an even spread over the level, so the questions cover all its lessons
    const step = Math.max(1, pool.length / QUIZ_WORDS);
    words[level] = Array.from({ length: Math.min(QUIZ_WORDS, pool.length) }, (_, i) => pool[Math.floor(i * step)]).map((w) => ({ w: w.word, m: w.meaning.trim() }));
  }
  return (
    <div className="mx-auto max-w-[120rem] px-3 py-4 sm:px-6 sm:py-5">
      <FarmGame words={words} />
    </div>
  );
}
