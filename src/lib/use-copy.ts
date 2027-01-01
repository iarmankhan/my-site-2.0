"use client";

import { useEffect, useState } from "react";

type CopyResult = "Copied" | "Selected";

/**
 * Copies text and says so for a moment. Where the browser does not allow that,
 * it selects the words on the page instead, so that you can copy them yourself.
 */
export function useCopy() {
  const [result, setResult] = useState<CopyResult | null>(null);

  useEffect(() => {
    if (!result) return;
    const timer = setTimeout(() => setResult(null), 2200);
    return () => clearTimeout(timer);
  }, [result]);

  async function copy(text: string, words: Element | null) {
    let done: CopyResult = "Copied";
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      done = "Selected";
      if (words instanceof HTMLTextAreaElement) {
        words.focus();
        words.select();
      } else if (words) window.getSelection()?.selectAllChildren(words);
    }
    setResult(done);
    return done;
  }

  return { result, copy };
}
