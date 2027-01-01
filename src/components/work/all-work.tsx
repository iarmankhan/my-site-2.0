"use client";

import Link from "next/link";
import { BackArrow } from "@/components/site/arrow";
import { useWhereabouts } from "@/components/site/place";
import { collectionPath } from "@/lib/places";
import { useNarrow } from "@/lib/use-media";

/** Back to the dark wall or the gallery, whichever you last used. */
export function AllWork() {
  const { collection } = useWhereabouts();
  const narrow = useNarrow();
  return (
    <Link
      className="back"
      href={collectionPath(collection, narrow)}
      scroll={false}
    >
      <BackArrow />
      All work
    </Link>
  );
}
