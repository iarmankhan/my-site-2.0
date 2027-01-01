/**
 * The two typefaces of the films. Preloaded here rather than in the layout, so that only a lesson page fetches them;
 * lesson.css declares Inter and base.css JetBrains, which code in a text uses too.
 */
export function JetBrainsAndInter() {
  return (
    <>
      <link rel="preload" as="font" type="font/woff2" href="/reel/fonts/inter.woff2" crossOrigin="anonymous" />
      <link rel="preload" as="font" type="font/woff2" href="/reel/fonts/jetbrains-mono.woff2" crossOrigin="anonymous" />
    </>
  );
}
