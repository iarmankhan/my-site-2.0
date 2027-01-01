"use client";

import { useEffect, useState } from "react";
import { companion } from "@/character/companion";
import { sound } from "@/lib/sound/sound";

type Result = "Copied" | "Selected";

/** Copies my address. Where that is not allowed, it selects the address instead. */
export function CopyEmail({ email }: { email: string }) {
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    if (!result) return;
    const timer = setTimeout(() => setResult(null), 2200);
    return () => clearTimeout(timer);
  }, [result]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(email);
      sound.play({ name: "copied" });
      companion.celebrate();
      setResult("Copied");
    } catch {
      const address = document.getElementById("contact-email");
      if (address) window.getSelection()?.selectAllChildren(address);
      companion.point("email");
      companion.react("sad", 1300);
      setResult("Selected");
    }
  }

  return (
    <button type="button" className="copy" onClick={copy}>
      <span role="status">{result}</span>
      {!result && "Copy"}
    </button>
  );
}
