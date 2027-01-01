import { parts } from "@/character/wardrobe";
import { caseStudies, type CaseStudyId } from "./case-studies";

type ToyId =
  | "spit-it-out"
  | "wherry"
  | "doodle-qr"
  | "fonts"
  | "let-me-finish"
  | "tiny"
  | "by-hand"
  | "lessons";
type ToolId = "git-tidy" | "agentic-debugger";
/** Pieces with nothing public to film. They get a drawing instead of a clip. */
export type DrawnPieceId = CaseStudyId | ToolId;
export type PieceId = ToyId | DrawnPieceId;

interface Fact {
  label: string;
  value: string;
  /** Set as code, because you can paste it. */
  code?: boolean;
}

interface PieceText<Id> {
  slug: Id;
  name: string;
  line: string;
  facts: Fact[];
}

/** One piece in the gallery, on the dark wall and up close. */
export type Piece =
  | ({ kind: "toy"; url: string } & PieceText<ToyId>)
  | ({ kind: "study" } & PieceText<CaseStudyId>)
  | ({ kind: "tool"; url: string; host: "npm" | "GitHub" } & PieceText<ToolId>);

const { head, top, bottom, extra } = parts;

const studyFacts: Record<CaseStudyId, Fact[]> = {
  "production-ai": [
    { label: "Where", value: "Somethings" },
    { label: "Made with", value: "LangGraph, LangChain and Vertex AI" },
    { label: "Status", value: "Both parts shipped" },
  ],
  "backend-platform": [
    { label: "Where", value: "Somethings" },
    { label: "Made with", value: "NestJS" },
    { label: "Used by", value: "The whole engineering team" },
  ],
};

/** In the order they are shown. */
export const pieces: readonly Piece[] = [
  {
    kind: "toy",
    slug: "spit-it-out",
    name: "Spit It Out",
    line: "A typing test where the words are teeth in a giant mouth. You have one breath.",
    url: "https://spititout.arman.wtf",
    facts: [
      { label: "A round", value: "30 seconds, one breath" },
      { label: "Counts", value: "Words a minute and accuracy" },
      { label: "Made with", value: "WebGL 2, no libraries" },
    ],
  },
  {
    kind: "toy",
    slug: "wherry",
    name: "Wherry",
    line: "A wooden typewriter that sends letters. Type one, seal it and share the link.",
    url: "https://wherry.arman.wtf",
    facts: [
      { label: "Comes from", value: "A boatyard" },
      { label: "You get", value: "A page, an envelope and a link" },
    ],
  },
  {
    kind: "toy",
    slug: "doodle-qr",
    name: "Doodle QR",
    line: "Give it a link and it draws you a QR code in marker. It really scans.",
    url: "https://qr.arman.wtf",
    facts: [
      { label: "Styles", value: "Doodle or icons, in five inks" },
      { label: "Save it as", value: "A PNG, an SVG or a video" },
      { label: "Your link", value: "Stays in your browser" },
    ],
  },
  {
    kind: "toy",
    slug: "fonts",
    name: "Fonts that compute",
    line: "One font does your sums. Another reads the digit you draw.",
    url: "https://fonts.arman.wtf",
    facts: [
      { label: "One font", value: "Reads digits on a 5 by 7 grid" },
      { label: "The other", value: "Adds, divides and sorts" },
      { label: "Where the answer comes from", value: "The font file" },
    ],
  },
  {
    kind: "toy",
    slug: "let-me-finish",
    name: "Let me finish",
    line: "An email field run by a clerk who stamps you wrong before you’re done typing.",
    url: "https://letmefinish.arman.wtf",
    facts: [
      {
        label: "To win",
        value: "Finish your address before the stamp lands",
      },
      { label: "What you type", value: "Is never sent or stored" },
      { label: "Made with", value: "TypeScript, no libraries" },
    ],
  },
  {
    kind: "toy",
    slug: "tiny",
    name: "Tiny me",
    line: "This guy, with his whole wardrobe. Dress him up.",
    url: "/tiny",
    facts: [
      {
        label: "Wardrobe",
        value: `${head.length} heads, ${top.length} tops, ${bottom.length} bottoms, ${extra.length} extras`,
      },
      {
        label: "Outfits",
        value: String(head.length * top.length * bottom.length * extra.length),
      },
    ],
  },
  {
    kind: "toy",
    slug: "by-hand",
    name: "Properties by hand",
    line: "Breathe on glass to set a blur, flick a ruler for easing, pump up a button for padding.",
    url: "/playground/properties-by-hand",
    facts: [
      { label: "Frost", value: "Sets backdrop blur" },
      { label: "Ruler", value: "Sets an easing curve" },
      { label: "Pump", value: "Sets padding" },
    ],
  },
  {
    kind: "toy",
    slug: "lessons",
    name: "Lessons",
    line: "One CSS idea each, about half a minute long. Stop anywhere and edit the code.",
    url: "/lessons",
    facts: [
      { label: "So far", value: "Six lessons" },
      {
        label: "Covers",
        value: "Grid, subgrid, :has(), fluid type, corners and height: auto",
      },
    ],
  },
  ...caseStudies.map(({ slug, name, line }) => ({
    kind: "study" as const,
    slug,
    name,
    line,
    facts: studyFacts[slug],
  })),
  {
    kind: "tool",
    slug: "git-tidy",
    name: "git-tidy",
    line: "Finds your dead Git branches and shows you the list before it deletes anything.",
    url: "https://www.npmjs.com/package/git-tidy-cli",
    host: "npm",
    facts: [
      { label: "Try it", value: "npx git-tidy-cli", code: true },
      { label: "By default", value: "Only shows, never deletes" },
      { label: "Works on", value: "Local and remote branches" },
    ],
  },
  {
    kind: "tool",
    slug: "agentic-debugger",
    name: "agentic-debugger",
    line: "Lets a coding agent log real values from your code while it runs.",
    url: "https://github.com/iarmankhan/agentic-debugger",
    host: "GitHub",
    facts: [
      { label: "It is", value: "An MCP server" },
      { label: "Reads", value: "JavaScript, TypeScript and Python" },
      { label: "Cleans up", value: "Takes its own logging back out" },
    ],
  },
];

export const pieceAt = (slug: string) =>
  pieces.findIndex((piece) => piece.slug === slug);
export const getPiece = (slug: string) =>
  pieces.find((piece) => piece.slug === slug);
