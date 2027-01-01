# arman.wtf

Source for [Arman's portfolio](https://arman.wtf): selected engineering work, experience, projects and writing.

The site is built with Next.js App Router, React, TypeScript and Tailwind CSS. Writing is authored in MDX and processed by Velite. Project and case-study content lives in `src/data/`; routes are in `src/app/`. It includes generated metadata, Open Graph images, a sitemap and an RSS feed.

## How it fits together

- `src/components/site/` is the frame that stays mounted: the text column, the stage, the floor with the menu, and the phone rooms.
- `src/character/` draws Tiny Arman as SVG strings. `figure.ts` composes a still picture, which the server and the share images use. `live/` animates it in the browser and `hanging/` is his phone version.
- `src/character/scenes.ts` holds what he wears, does and feels in each place.
- `src/lib/places.ts` maps every URL to a place. On phones a menu page starts shut and `?open` opens it.
- `src/components/work/torch.tsx` is the Work page: a dark wall (a blueprint in the light theme, see `src/styles/blueprint.css`) with a light that `torch-motion.ts` moves. Each picture needs a still, its clip and a `-sketch.webp` in `public/work/`.
- `src/lib/sound/` makes every sound in the browser with Web Audio, so there are no audio files. `voices.ts` says what each one is made of and `sound.ts` when it may play.
- `src/styles/` holds the design tokens and layout, imported in order by `src/app/globals.css`.

## Run locally

Requires Node.js 22 or later and pnpm.

```sh
corepack pnpm install
corepack pnpm dev
```

The development server uses `http://localhost:3002`.

## Check a change

```sh
corepack pnpm type-check
corepack pnpm build
```

The production build generates static routes for the portfolio and case studies. Content about employer systems is intentionally limited to verified, public-safe descriptions; this repository contains no employer source code.
