"use client";

import { useEffect, useRef, useState } from "react";
import { listenOnce } from "@/lib/sound";

const PROBLEM: Record<string, string> = {
  "not-allowed": "Trình duyệt chưa cho dùng micro.",
  "service-not-allowed": "Trình duyệt chưa cho dùng micro.",
  "no-speech": "Chưa nghe thấy gì. Bấm micro rồi nói to, rõ hơn nhé.",
};

/** The microphone, listening once at a time. `start` again while it listens stops it. */
export function useMic(onHeard: (text: string) => void) {
  const [listening, setListening] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const stop = useRef<(() => void) | null>(null);
  useEffect(() => () => stop.current?.(), []);
  const start = () => {
    if (listening) {
      stop.current?.();
      return;
    }
    setProblem(null);
    setListening(true);
    stop.current = listenOnce({
      onResult: onHeard,
      onError: (code) => setProblem(PROBLEM[code] ?? "Chưa nghe được. Thử lại, hoặc bỏ qua câu này."),
      onEnd: () => setListening(false),
    });
  };
  return { listening, problem, start };
}
