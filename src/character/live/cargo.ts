import { drawCargo, drawLoad, type Load } from "../figure";
import type { Tiny } from "./tiny";

const LANDING: Keyframe[] = [
  {
    transform: "translateY(-124px) rotate(-24deg)",
    easing: "cubic-bezier(.5,0,.9,.6)",
  },
  {
    transform: "translateY(0) rotate(4deg)",
    offset: 0.5,
    easing: "cubic-bezier(.1,.6,.4,1)",
  },
  {
    transform: "translateY(-20px) rotate(-5deg)",
    offset: 0.69,
    easing: "cubic-bezier(.6,0,.9,.6)",
  },
  {
    transform: "translateY(0) rotate(2deg)",
    offset: 0.86,
    easing: "ease-out",
  },
  { transform: "none" },
];

/** The thing on his head: it drops in, gets tossed, and flies off when the next one comes. */
export class Cargo {
  load: Load;
  flipped = false;
  private busy = false;
  private landing?: Animation;

  constructor(
    private readonly tiny: Tiny,
    load: Load,
  ) {
    this.load = load;
  }

  private get still() {
    return this.tiny.media.still.matches;
  }
  private get element() {
    return this.tiny.rig.find("cargo");
  }

  redraw() {
    const host = this.tiny.rig.part("load");
    const focused = host.contains(document.activeElement);
    host.innerHTML = drawLoad(this.tiny.look());
    if (focused)
      host.querySelector<SVGElement>("[tabindex]")?.focus({
        preventScroll: true,
      });
    this.tiny.changed("look");
  }

  carry(next: Load) {
    if (next === this.load) return;
    this.landing?.cancel();
    this.throwAway();
    this.load = next;
    this.flipped = this.busy = false;
    this.redraw();
    if (!next || this.still) return;
    this.element?.animate(LANDING, { duration: 600 });
    this.dip(295);
    this.tiny.gaze.glanceUp();
  }

  /** Retires the real thing from where it is in the air, even in the middle of a toss. */
  private throwAway() {
    const { rig } = this.tiny;
    const cargo = this.element;
    const falling = rig.part("falling");
    const from = cargo?.getCTM();
    const to = falling.getCTM();
    if (!cargo || !from || !to || this.still) return;
    const { a, b, c, d, e, f } = to.inverse().multiply(from);
    const ghost = document.createElementNS("http://www.w3.org/2000/svg", "g");
    ghost.setAttribute("transform", `matrix(${a} ${b} ${c} ${d} ${e} ${f})`);
    ghost.setAttribute("aria-hidden", "true");
    const { opacity } = getComputedStyle(cargo);
    cargo.removeAttribute("data-rig");
    for (const animation of cargo.getAnimations()) animation.cancel();
    ghost.append(cargo);
    falling.append(ghost);
    cargo.animate(
      [
        { opacity, transform: "none" },
        { opacity: 0, transform: "translate(44px,-32px) rotate(18deg)" },
      ],
      { duration: 255, easing: "ease-out", fill: "forwards" },
    ).onfinish = () => ghost.remove();
  }

  /** His head gives a little under the weight. */
  private dip(delay: number) {
    this.landing?.cancel();
    if (this.still) return;
    this.landing = this.tiny.rig
      .part("dip")
      .animate(
        [
          { transform: "none" },
          { transform: "translateY(7px)", offset: 0.3 },
          { transform: "none" },
        ],
        { duration: 300, delay, easing: "ease-out" },
      );
  }

  /** Up it goes, and it comes down as its other side. */
  toss() {
    const cargo = this.element;
    if (!cargo || this.busy) return;
    if (this.load === "books") return this.wobble();
    const flip = () => {
      this.flipped = !this.flipped;
      cargo.innerHTML = drawCargo(this.tiny.look());
    };
    if (this.still) return flip();
    this.busy = true;
    this.tiny.react("surprised", 640);
    this.tiny.gaze.up();
    for (const animation of cargo.getAnimations()) animation.finish();
    cargo.style.transformBox = "fill-box";
    cargo.style.transformOrigin = "center";
    const up = cargo.animate(
      [
        { transform: "none" },
        { transform: "translateY(-84px) rotate(180deg)" },
      ],
      {
        duration: 290,
        easing: "cubic-bezier(.1,.6,.5,1)",
        fill: "forwards",
      },
    );
    const current = () => cargo === this.element;
    up.finished
      .then(() => {
        if (!current()) return;
        flip();
        up.cancel();
        cargo.animate(
          [
            {
              transform: "translateY(-84px) rotate(180deg)",
              easing: "cubic-bezier(.5,0,.9,.5)",
            },
            { transform: "translateY(0) rotate(360deg)", offset: 0.62 },
            { transform: "translateY(-9px) rotate(356deg)", offset: 0.8 },
            { transform: "translateY(0) rotate(360deg)" },
          ],
          { duration: 480 },
        );
        this.dip(280);
        window.setTimeout(() => {
          if (!current()) return;
          this.busy = false;
          this.tiny.gaze.rest();
          this.tiny.react("laugh", 900, "");
        }, 480);
      })
      // The thing was replaced on its way up, which cancels the animation.
      .catch(() => {
        if (current()) this.busy = false;
      });
  }

  private wobble() {
    if (!this.still)
      this.tomes().forEach((book, i) =>
        book.animate(
          [0, -9, 8, -6, 4, 0].map((x) => ({
            transform: `translateX(${x * (i + 1) * 0.55}px)`,
          })),
          { duration: 900, easing: "ease-in-out" },
        ),
      );
    this.tiny.gaze.glanceUp();
    this.tiny.react("surprised", 900);
  }

  /** The essay you point at slides out of the pile. */
  pullBook(slug: string) {
    for (const book of this.tomes()) {
      book.style.transition = this.still
        ? "none"
        : "transform .3s cubic-bezier(.3,1.6,.5,1)";
      book.style.transform =
        book.dataset.tome === slug ? "translateX(-24px) rotate(-3deg)" : "none";
    }
  }

  private tomes() {
    return [
      ...this.tiny.rig.part("load").querySelectorAll<SVGGElement>(".tome"),
    ];
  }
}
