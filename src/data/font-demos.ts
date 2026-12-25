import rules from "@/data/font-demo-rules.json";

export type FontDemoName = keyof typeof rules | "pet";

export interface FontDemoTry {
  label: string;
  text: string;
  note: string;
  /** The font gets this one wrong, so the result line warns. */
  wrong?: boolean;
}

interface FontDemoData {
  /** File in public/fonts/font-demos, declared as "Font demo <name>" in font-demo.css. */
  file: string;
  size: string;
  /** The exact rules compiled into the font. Left out when they are too long to show. */
  rules?: string;
  sample: string;
  /** What a screen reader calls the box. */
  label: string;
  /** One line about the sample. */
  note: string;
  tries: FontDemoTry[];
  /** Rules to highlight, by how the line starts. */
  highlight?: string[];
  /** For long rules: the lines shown while folded, by how the line starts. */
  excerpt?: string[];
}

export const fontDemos: Record<FontDemoName, FontDemoData> = {
  swap: {
    file: "01-swap.ttf",
    size: "10 KB",
    rules: rules.swap,
    sample: "a banana and a cat",
    label: "Text where every a is drawn as an o",
    note: "The text says banana. Only the drawing changed.",
    tries: [
      {
        label: "avocado",
        text: "avocado",
        note: "Two a’s in the text, two extra o’s on screen.",
      },
      {
        label: "AAA aaa",
        text: "AAA aaa",
        note: "Capital A is a different glyph, so the rule skips it.",
      },
    ],
    highlight: ["sub a by o"],
  },
  ligature: {
    file: "02-ligature.ttf",
    size: "11 KB",
    rules: rules.ligature,
    sample: "i <3 fonts",
    label: "Text where less-than and three become a heart",
    note: "Two characters in the text, one heart on screen.",
    tries: [
      {
        label: "<3<3<3",
        text: "<3<3<3",
        note: "Six characters, three glyphs.",
      },
      {
        label: "< 3",
        text: "< 3",
        note: "The space is a glyph too, so < and 3 are no longer next to each other.",
      },
    ],
    highlight: ["sub less three"],
  },
  colour: {
    file: "03-colour.ttf",
    size: "11 KB",
    rules: rules.colour,
    sample: "lol, hello, lollipop",
    label: "Text where lol turns red",
    note: "The first one is right. The last one is not.",
    tries: [
      {
        label: "lol",
        text: "lol",
        note: "All three neighbours are there, so all three letters turn red.",
      },
      {
        label: "lo",
        text: "lo",
        note: "Only two of the three, so nothing happens.",
      },
      {
        label: "lollipop",
        text: "lollipop",
        note: "Wrong. The rule finds l, o, l and doesn’t care what comes next.",
        wrong: true,
      },
    ],
    highlight: ["sub l' lookup"],
  },
  boundary: {
    file: "04-boundary.ttf",
    size: "11 KB",
    rules: rules.boundary,
    sample: "cat concatenate scatter a cat.",
    label: "Text where cat turns red only as a whole word",
    note: "Only the two whole words turn red.",
    tries: [
      {
        label: "cat",
        text: "cat",
        note: "No letter on either side, so it turns red.",
      },
      {
        label: "concatenate",
        text: "concatenate",
        note: "There’s a letter before it, so the ignore line stops it.",
      },
      {
        label: "MEOWcat",
        text: "MEOWcat",
        note: "Still wrong. The @letter list only has lowercase letters in it.",
        wrong: true,
      },
    ],
    highlight: ["ignore sub"],
  },
  generated: {
    file: "05-generated.ttf",
    size: "12 KB",
    rules: rules.generated,
    sample: "a goose ate my banana noodle",
    label: "Text where five funny words turn red",
    note: "Three of the five words on the list are in here.",
    tries: [
      {
        label: "yeet the pickle",
        text: "yeet the pickle",
        note: "Two of the five words.",
      },
      {
        label: "gooses",
        text: "gooses",
        note: "Not on the list, and the ignore line sees the extra s.",
      },
    ],
    highlight: ["sub g' lookup"],
    excerpt: [
      "feature",
      "ignore sub @letter g'",
      "ignore sub g'",
      "sub g' lookup",
      "} calt",
    ],
  },
  table: {
    file: "06-table.ttf",
    size: "13 KB",
    rules: rules.table,
    sample: "3+4= and 9+8=",
    label: "Sums of two single digits, answered by the font",
    note: "The purple digits aren’t in the text. Turn the rules off to see what is.",
    tries: [
      { label: "7+8=", text: "7+8=", note: "One of the 100 rules matches." },
      {
        label: "7+8",
        text: "7+8",
        note: "No =, so there is nothing to put an answer after.",
      },
      {
        label: "12+5=",
        text: "12+5=",
        note: "Wrong. The rule only sees 2+5=, one digit on each side.",
        wrong: true,
      },
    ],
    highlight: ["sub three plus four"],
    excerpt: ["lookup is7 ", "feature", "sub three plus four", "} calt"],
  },
  counting: {
    file: "07-counting.ttf",
    size: "11 KB",
    rules: rules.counting,
    sample: "|||||=",
    label: "Bars, counted by the font",
    note: "To add your own bars, type them before the = sign.",
    tries: [
      {
        label: "3 bars",
        text: "|||=",
        note: "Three groups find a bar. The other six find nothing.",
      },
      {
        label: "9 bars",
        text: "|||||||||=",
        note: "All nine groups find a bar.",
      },
      {
        label: "12 bars",
        text: "||||||||||||=",
        note: "Wrong. There are nine groups, so it can’t count past 9.",
        wrong: true,
      },
    ],
    highlight: ["lookup plusOne", "lookup look0", "lookup look1 "],
    excerpt: [
      "lookup plusOne",
      "feature",
      "lookup begin",
      "lookup look0",
      "lookup look1 ",
      "} calt",
    ],
  },
  neuron: {
    file: "08-neuron.ttf",
    size: "12 KB",
    rules: rules.neuron,
    sample: "#..#..###=",
    label: "Nine pixels, judged by the font",
    note: "Click a pixel, or type # and . in the box. The numbers are the weights.",
    tries: [
      { label: "L", text: "#..#..###=", note: "Every pixel is right." },
      {
        label: "One missing",
        text: "#..#..##.=",
        note: "One # became a . and it’s still a yes.",
      },
      {
        label: "Two missing",
        text: "#..#..#..=",
        note: "Too many are gone. The total is no longer above zero.",
      },
      {
        label: "One extra",
        text: "##.#..###=",
        note: "One wrong pixel is forgiven too.",
      },
      {
        label: "All filled",
        text: "#########=",
        note: "It has the whole L in it, but the extra pixels pull the total down.",
      },
      {
        label: "Only 8 pixels",
        text: "#..#..##=",
        note: "The rules wait for exactly nine pixels, so there is no answer at all.",
      },
    ],
    highlight: ["lookup pixel0", "lookup pixel1 ", "sub [v27"],
    excerpt: [
      "lookup decide",
      "sub [v27",
      "feature",
      "lookup begin",
      "lookup pixel0",
      "lookup pixel1 ",
      "lookup answer",
      "} calt",
    ],
  },
  pet: {
    file: "Comma.woff2",
    size: "530 KB",
    sample: "hello",
    label: "One line of text with a pet at the end that reacts to it",
    note: "Keep typing. It stays at the end of the line and eats every letter.",
    tries: [
      {
        label: "i’m sad",
        text: "i'm sad",
        note: "Sad is one of the words it knows.",
      },
      {
        label: "i am so angry",
        text: "i am so angry",
        note: "This one is on its list too, and it goes red.",
      },
      {
        label: "i am confused",
        text: "i am confused",
        note: "The question marks are part of the drawing. They’re not in the text.",
      },
      {
        label: "i’m not sad",
        text: "i'm not sad",
        note: "Not flips the next feeling, so it’s happy.",
      },
      {
        label: "extraordinarily",
        text: "extraordinarily",
        note: "Fifteen letters without a break, so it’s as round as it gets.",
      },
      {
        label: "nobody is sad",
        text: "nobody is sad",
        note: "Wrong. It knows what not does, but nobody is just more food.",
        wrong: true,
      },
    ],
  },
};
