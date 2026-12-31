import type { Metadata } from "next";
import { getPiece, pieces } from "@/data/work";
import { pageMetadata } from "@/lib/seo";

interface Props {
  params: Promise<{ slug: string }>;
}

export const dynamicParams = false;

export function generateStaticParams() {
  return pieces.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const piece = getPiece((await params).slug);
  if (!piece) return {};
  return pageMetadata({
    title: piece.name,
    description: piece.line,
    path: `/projects/${piece.slug}`,
  });
}

/** Drawn by the layout. */
export default function PiecePage() {
  return null;
}
