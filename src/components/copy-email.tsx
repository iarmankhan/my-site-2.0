"use client";

import { companion } from "@/character/companion";
import { CopyButton } from "@/components/copy-button";
import { sound } from "@/lib/sound/sound";
import { useCopy } from "@/lib/use-copy";

/** Copies my address. Where that is not allowed, it selects the address instead. */
export function CopyEmail({ email }: { email: string }) {
  const { result, copy } = useCopy();

  async function copyEmail() {
    const done = await copy(email, document.getElementById("contact-email"));
    if (done === "Copied") {
      sound.play({ name: "copied" });
      companion.celebrate();
    } else {
      companion.point("email");
      companion.react("sad", 1300);
    }
  }

  return <CopyButton result={result} onClick={copyEmail} />;
}
