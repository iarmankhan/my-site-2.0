import type { JobId } from "@/data/experience";
import type { PieceId } from "@/data/work";
import {
  isWorkView,
  roomOf,
  type Library,
  type Place,
  type Room,
} from "@/lib/places";
import { stances, isSitting, type Stance } from "../arms";
import { doodle, face, shutsEyes, type Mood } from "../art/face";
import { ink, red } from "../art/draw";
import {
  describe,
  drawClothes,
  drawFigure,
  drawHint,
  drawRoom,
  firstLook,
  latestJob,
  loadFor,
  moodFor,
  placements,
  stanceFor,
  type Look,
} from "../figure";
import {
  contactStance,
  isJob,
  isThing,
  jobLooks,
  peekMood,
  roomOutfit,
  sceneOf,
} from "../scenes";
import {
  change,
  listOutfit,
  partNames,
  type Outfit,
  type Part,
  type WardrobeButton,
} from "../wardrobe";
import type { TorchLight } from "../torch";
import { sound } from "@/lib/sound/sound";
import { zen } from "@/lib/zen";
import { LiveArms } from "./arms";
import { Cargo } from "./cargo";
import { Fidgets } from "./fidgets";
import { Gaze } from "./gaze";
import type { Media } from "./media";
import { listen } from "./listen";
import { Rig } from "./rig";
import { Timers } from "./timers";
import { bodyOffstage, peekIn, stepsTo } from "./walk";

/** What changed about him, for whoever draws him elsewhere. */
export type Change = "look" | "mood" | "job" | "arrival";

interface Options {
  stage: HTMLElement;
  picture: SVGSVGElement;
  /** The column of text next to him. */
  view: HTMLElement;
  media: Media;
  library: Library;
  place: Place;
  onChange: (change: Change) => void;
  /** Read out by screen readers. */
  announce: (text: string) => void;
}

/** How long he squints, laughs or winks before he looks at you again. */
const WATCH_MS = 900;

const isPart = (name: string): name is Part =>
  (partNames as string[]).includes(name);
/**
 * The figure on the page, brought to life. React decides where he is and says
 * so with `arrive`; everything he does there is decided here, outside React,
 * because most of it changes every frame.
 */
export class Tiny {
  readonly stage: HTMLElement;
  readonly media: Media;
  readonly rig: Rig;
  readonly arms: LiveArms;
  readonly gaze: Gaze;
  place: Place;
  mood: Mood;
  /** The mood has lasted a while, so eyes that it shut are open again and can follow you. */
  watching = false;
  /** Left alone at home he has a chai, then nods off. */
  idle: "no" | "tea" | "asleep" = "no";
  job: JobId = latestJob;
  /** You read in zen mode, so he is not there. */
  away = false;
  /** What his torch is on. */
  light: TorchLight | null = null;

  readonly picture: SVGSVGElement;
  readonly view: HTMLElement;
  private readonly library: Library;
  private readonly onChange: (change: Change) => void;
  private readonly announce: (text: string) => void;
  private readonly timers = new Timers();
  private readonly listening = new AbortController();
  private readonly fidgets: Fidgets;
  private readonly cargo: Cargo;

  /** What you dressed him in at home. He keeps it on everywhere. */
  private chosen: Outfit | null = null;
  /** The room whose link you point at on the home page. He tries on its clothes. */
  private preview: Room | null = null;
  /** The item you point at. */
  private active = "";
  /** A short reaction on top of his mood, and the doodle that goes with it. */
  private flash: Mood | "" = "";
  private flashMark: Mood | "" = "";
  /** A short pose on top of the room's. */
  private strike: Stance | "" = "";
  /** He has stopped waving. */
  private relaxed = false;
  /** You read an essay to the end. */
  private finished = false;
  private tapped = false;
  private first = true;
  private sitting?: boolean;
  private drawnStance?: Stance;
  private mark = "";
  private pokes = 0;
  private leaf = 0;
  /** Where he last stood, so that he can walk from there. */
  private spot?: DOMRect;
  private walk?: Animation;

  constructor(options: Options) {
    this.stage = options.stage;
    this.picture = options.picture;
    this.view = options.view;
    this.media = options.media;
    this.library = options.library;
    this.place = options.place;
    this.onChange = options.onChange;
    this.announce = options.announce;

    const look = firstLook(this.place, this.library);
    this.mood = look.mood;
    this.picture.innerHTML = `<title id="description">${describe(look)}</title>${drawFigure(look)}`;
    const animated = () => !this.first && !this.media.still.matches;
    this.rig = new Rig(this.picture, animated);
    for (const [layer, art] of Object.entries({
      ...drawRoom(look),
      ...drawClothes(look),
      hint: drawHint(look.place, "", false),
    }))
      this.rig.assume(layer as Parameters<Rig["assume"]>[0], art);
    this.arms = new LiveArms(
      this.rig,
      stances[look.stance],
      () => ({ top: this.worn.top, place: this.place }),
      animated,
    );
    this.gaze = new Gaze(this, this.timers);
    this.cargo = new Cargo(this, look.load);
    this.fidgets = new Fidgets(this, this.timers);
    listen(this, this.listening.signal);
  }

  destroy() {
    this.listening.abort();
    this.timers.clearAll();
    this.fidgets.stop();
    this.gaze.stop();
    this.arms.stop();
  }

  /* What he looks like now. */

  get room() {
    return roomOf(this.place);
  }
  get worn(): Outfit {
    if (this.chosen) return this.chosen;
    if (this.preview) return roomOutfit(this.preview);
    if (this.place.page === "experience") return jobLooks[this.job].wear;
    return sceneOf(this.place).own;
  }
  get stance(): Stance {
    if (this.strike) return this.strike;
    if (this.place.page === "home") {
      if (this.idle !== "no") return "chai";
      return this.relaxed && !this.media.still.matches ? "stand" : "wave";
    }
    return (
      (this.place.page === "contact" && contactStance[this.active]) ||
      stanceFor(this.place, this.job)
    );
  }
  /** The doodle beside his head. */
  get doodle() {
    return this.mark;
  }
  get load() {
    return this.cargo.load;
  }
  /** Nothing else has his attention, so he may fidget. */
  get free() {
    const hidden =
      document.hidden ||
      (this.media.narrow.matches &&
        document.documentElement.dataset.room === "open");
    return (
      !hidden &&
      !this.flash &&
      !this.strike &&
      !this.preview &&
      this.idle !== "asleep" &&
      this.place.page !== "essay"
    );
  }
  look(): Look {
    return {
      place: this.place,
      library: this.library,
      job: this.job,
      worn: this.worn,
      stance: this.stance,
      mood: this.mood,
      load: this.cargo.load,
      flipped: this.cargo.flipped,
    };
  }
  changed(change: Change) {
    this.onChange(change);
  }

  /* Mood. One resting face for where he is, sometimes a short reaction on top of it. */

  private get restingMood(): Mood {
    if (this.idle === "asleep") return "sleepy";
    if (this.idle === "tea") return "calm";
    if (this.preview) return peekMood[this.preview];
    if (this.place.page === "essay" && this.finished) return "smile";
    const item =
      this.light?.piece ||
      this.active ||
      (this.place.page === "story" ? this.place.study : "");
    return moodFor(this.place, this.job, item);
  }

  wear(next: Mood, watching = false) {
    this.showMark(next);
    this.rig.part("dip").classList.toggle("doze", next === "sleepy");
    if (next === this.mood && watching === this.watching) return;
    this.mood = next;
    this.watching = watching;
    const host = this.rig.part("tilt").querySelector<SVGGElement>(".face")!;
    const eyes = () => host.querySelector(".eyes");
    const swap = () => {
      host.innerHTML = face(this.mood, this.watching);
      this.gaze.refresh();
    };
    if (this.first || this.media.still.matches) swap();
    else {
      // Faces change behind a blink, so the drawing never jumps from one to the next.
      const open = { transform: "scaleY(1)" };
      const closed = { transform: "scaleY(.06)" };
      eyes()?.animate([open, closed], { duration: 75, fill: "forwards" });
      this.timers.set(
        "blink",
        () => {
          swap();
          eyes()?.animate([closed, open], 110);
        },
        75,
      );
    }
    this.rig.move("tilt", placements(this.look()).tilt);
    this.describe();
    this.changed("mood");
  }

  private showMark(mood: Mood) {
    const lasting =
      this.idle === "asleep" ||
      (this.place.page === "contact" && this.active !== "");
    const mark = doodle(this.flash ? this.flashMark : lasting ? mood : "");
    if (mark === this.mark) return;
    this.mark = mark;
    this.rig.part("mark").innerHTML =
      mark && `<g class="pop"><g class="drift">${mark}</g></g>`;
    this.picture.classList.toggle("marked", mark !== "");
  }

  private describe() {
    this.picture.querySelector("#description")!.textContent = describe({
      mood: this.mood,
      worn: this.worn,
    });
  }

  /** Back to his resting face. Running down a list should not flick through faces, so that waits a moment. */
  settle(wait = 0) {
    this.timers.clear("settle", "watch");
    if (this.flash) return;
    const rest = () => {
      if (this.flash) return;
      const mood = this.restingMood;
      this.wear(mood, mood === this.mood && this.watching);
      if (!this.watching && shutsEyes(mood) && mood !== "sleepy")
        this.timers.set("watch", () => this.wear(mood, true), WATCH_MS);
    };
    if (wait && !this.first) this.timers.set("settle", rest, wait);
    else rest();
  }

  react(mood: Mood, ms = 1100, mark: Mood | "" = mood) {
    this.timers.clear("settle", "watch");
    this.flashMark = mark;
    this.flash = mood;
    this.wear(mood);
    this.timers.set(
      "flash",
      () => {
        this.flash = "";
        this.settle();
      },
      ms,
    );
  }

  /** With the torch his left arm goes wherever the light is by the time he gets there. */
  private async takePose(stance: Stance, ms: number) {
    const pose = stances[stance];
    const { light } = this;
    const aims = stance === "torch" && light;
    const arrived = await this.arms.move(
      aims ? [pose[0], light.arm] : pose,
      ms,
    );
    if (arrived && aims) this.aim();
  }

  private aim() {
    if (this.light && this.stance === "torch") this.arms.aim(this.light.arm);
  }

  /** The torch has moved, or you left it behind. */
  shine(light: TorchLight | null) {
    const before = this.light?.piece;
    this.light = light;
    this.aim();
    this.gaze.wake();
    if (light && light.piece !== before) this.settle(120);
  }

  private pose(stance: Stance, ms: number) {
    this.strike = stance;
    this.paint({ quiet: true });
    this.timers.set(
      "strike",
      () => {
        this.strike = "";
        this.paint({ quiet: true });
      },
      ms,
    );
  }

  /* Going places. */

  /** `lit` is what the torch is on, in case he takes that to the gallery. */
  arrive(place: Place, lit: PieceId) {
    const before = this.place;
    const moved = JSON.stringify(place) !== JSON.stringify(before);
    if (moved && isWorkView(before) && isWorkView(place))
      return this.turnTo(place, before, lit);

    this.timers.clear(
      "flash",
      "strike",
      "settle",
      "watch",
      "point",
      "peek",
      "relax",
    );
    this.flash = this.strike = "";
    this.idle = "no";
    this.finished = this.relaxed = false;
    this.place = place;
    this.preview = null;
    this.active = "";
    this.setJob(latestJob);
    const wasAway = this.away;
    this.away = this.unwanted;
    if (this.away !== wasAway && !this.first) this.cross();
    else if (!this.away) this.stroll();

    this.gaze.rest();
    this.paint();
    this.paintRoom();
    const load = loadFor(
      place,
      before.page === "story" ? before.study : undefined,
    );
    if (load !== this.cargo.load) this.cargo.carry(load);
    else if (load === "books") this.cargo.redraw();
    if (place.page === "gallery") this.highlight(load);
    if (isWorkView(place)) this.active = load;
    if (place.page === "experience") this.active = this.job;
    this.settle();
    this.hint();
    this.stir();
    this.greet(before);

    if (this.first)
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          this.stage.dataset.moving = "";
        }),
      );
    this.first = false;
    this.changed("arrival");
  }

  /** Between the gallery, the dark wall and one piece up close he stays put and only swaps what he carries. */
  private turnTo(place: Place, before: Place, lit: PieceId) {
    this.timers.clear("strike");
    this.strike = "";
    this.place = place;
    this.active = "";
    this.spot = this.stage.getBoundingClientRect();
    const piece =
      place.page === "look"
        ? place.piece
        : before.page === "look"
          ? before.piece
          : lit;
    if (place.page === "torch") this.cargo.carry("");
    else this.point(piece);
    this.paint({ quiet: true });
    this.paintRoom();
    this.changed("arrival");
  }

  private greet(before: Place) {
    const { page } = this.place;
    const still = this.media.still.matches;
    if (page === "home" || page === "contact")
      this.fidgets.restless(650, "wag");
    else this.fidgets.restless();
    if (page === "home" && !still)
      this.timers.set(
        "relax",
        () => {
          this.relaxed = true;
          if (!this.strike && this.idle === "no") this.paint({ quiet: true });
        },
        5200,
      );
    if (
      page === "contact" &&
      (this.first || before.page !== "contact") &&
      !still
    ) {
      this.react("laugh", 1300, "");
      this.pose("raised", 1000);
    }
  }

  private get unwanted() {
    return this.place.page === "essay" && zen.isOn();
  }

  /** For zen mode he gets up and leaves, reading on. Afterwards he looks around the corner first. */
  stepAside() {
    if (this.away === this.unwanted) return;
    this.away = this.unwanted;
    this.cross({ peeks: !this.away });
    this.paint();
    this.paintRoom();
    if (!this.away && this.strike) this.react("wink", 1500, "");
    this.changed("arrival");
  }

  /** Walks off the side of the page, or back in from there. He can turn around halfway. */
  private cross({ peeks = false } = {}) {
    const { stage, away } = this;
    const turning = stage.dataset.walking !== undefined;
    const reached = turning
      ? new DOMMatrix(getComputedStyle(stage).transform).m41
      : undefined;
    this.timers.clear("strike");
    this.walk?.cancel();
    this.strike = "";
    // Zen mode hides him unless he is walking: see zen.css.
    stage.dataset.walking = "";
    const before = this.spot;
    const now = stage.getBoundingClientRect();
    this.spot = now;
    if (!now.width || !now.height || this.media.still.matches) {
      delete stage.dataset.walking;
      return;
    }
    this.strike = this.place.page === "essay" ? "walking" : "stand";

    const off = bodyOffstage(now);
    const start =
      reached !== undefined
        ? { x: reached }
        : !away
          ? { x: off }
          : before?.width
            ? {
                x: before.left + before.width / 2 - now.left - now.width / 2,
                y: before.bottom - now.bottom,
                scale: before.height / now.height,
              }
            : { x: 0 };
    const walk = (this.walk =
      peeks && reached === undefined
        ? stage.animate(...peekIn(now))
        : stage.animate(...stepsTo(away ? off : 0, now, start)));
    walk.finished.then(
      () => {
        delete stage.dataset.walking;
        if (away) return;
        this.strike = "";
        this.paint();
        this.paintRoom();
      },
      // He turned around, or you went to another page.
      () => {},
    );
  }

  /** He walks to his new spot instead of jumping there. */
  private stroll() {
    this.walk?.cancel();
    delete this.stage.dataset.walking;
    const before = this.spot;
    const now = this.stage.getBoundingClientRect();
    this.spot = now;
    if (
      !before?.width ||
      !now.height ||
      this.media.still.matches ||
      this.media.narrow.matches
    )
      return;
    const scale = before.height / now.height;
    // The floor is higher at home. It moves as fast as he does: see floor.css.
    const dy = before.bottom - now.bottom;
    if (
      Math.abs(before.left - now.left) < 4 &&
      Math.abs(scale - 1) < 0.02 &&
      !dy
    )
      return;
    const dx = before.left + before.width / 2 - now.left - now.width / 2;
    const transformOrigin = "50% 100%";
    this.walk = this.stage.animate(
      [
        {
          transformOrigin,
          transform: `translate(${dx}px,${dy}px) scale(${scale})`,
        },
        { transformOrigin, transform: "none" },
      ],
      { duration: 620, easing: "cubic-bezier(.3,.8,.25,1)" },
    );
  }

  resized() {
    this.gaze.wake();
    this.spot = this.stage.getBoundingClientRect();
  }

  /* Drawing. */

  /** `quiet` means no hop, for when only his arms have something to say. */
  private paint({ quiet = false } = {}) {
    const look = this.look();
    const clothes = drawClothes(look);
    const { rig } = this;
    const { stance } = look;
    const sitting = isSitting(stance);
    const focused = (document.activeElement as HTMLElement | null)?.dataset
      ?.act;
    const spot = placements(look);
    rig.move("doll", spot.doll);
    rig.move("tilt", spot.tilt);
    rig.move("perch", spot.perch);
    this.keepTime(Boolean(sceneOf(this.place).beat));

    // Sitting down changes his whole outline, so that swaps at the top of the hop. Arms alone just move there.
    const cut = this.sitting !== undefined && this.sitting !== sitting;
    const dress = () => {
      const turned = this.drawnStance !== stance;
      this.sitting = sitting;
      this.drawnStance = stance;
      rig.swap("trousers", clothes.trousers, cut);
      rig.swap("jacket", clothes.jacket);
      rig.swap("accessory", clothes.accessory, cut);
      rig.swap("lap", clothes.lap, cut);
      rig.swap("laptop", clothes.laptop, cut);
      rig.swap("over", clothes.over, true);
      if (cut || turned) void this.takePose(stance, cut ? 0 : 480);
      else this.arms.redraw();
    };
    this.timers.clear("dress");
    const jumping = !quiet && this.place.page !== "experience" && this.hop();
    if (cut && jumping) this.timers.set("dress", dress, 130);
    else dress();
    rig.swap("hat", clothes.hat);
    rig.swap("phones", clothes.phones);
    if (focused)
      this.picture
        .querySelector<SVGElement>(`[data-act="${focused}"][tabindex]`)
        ?.focus({ preventScroll: true });
    rig.move("grow", spot.grow);
    this.gaze.refresh();
    this.changed("look");
    this.settle();
    this.describe();
  }

  private paintRoom() {
    const look = this.look();
    const { env, measure } = drawRoom(look);
    // The grass stays behind when he gets up.
    this.rig.swap("env", this.strike === "walking" ? "" : env);
    this.rig.swap("measure", measure);
    this.rig.move("measure", placements(look).measure);
  }

  private hint() {
    this.rig.swap("hint", drawHint(this.place, this.active, this.tapped));
  }

  /** He nods to the music at work, and comes to rest from wherever his head is when it stops. */
  private keepTime(beat: boolean) {
    const rhythm = this.rig.part("rhythm");
    if (!beat && rhythm.classList.contains("beat") && !this.media.still.matches)
      rhythm.animate(
        [
          { transform: getComputedStyle(rhythm).transform },
          { transform: "none" },
        ],
        { duration: 280, easing: "ease-out" },
      );
    rhythm.classList.toggle("beat", beat);
  }

  private hop() {
    const body = this.rig.part("hop");
    if (
      this.first ||
      this.media.still.matches ||
      body.getAnimations().length > 0
    )
      return false;
    body.animate(
      [
        { transform: "none", easing: "ease-out" },
        {
          transform: "translateY(-8px) rotate(2deg)",
          offset: 0.35,
          easing: "ease-in",
        },
        {
          transform: "translateY(1px) scale(1.02,.985)",
          offset: 0.72,
          easing: "ease-out",
        },
        { transform: "none" },
      ],
      380,
    );
    return true;
  }

  /* What you can do to him. */

  dress(button: WardrobeButton) {
    const shuffled = button === "shuffle";
    sound.play({ name: shuffled ? "shuffle" : "clothes" });
    this.chosen = change(this.worn, button);
    this.paint();
    this.react(
      shuffled ? "surprised" : "laugh",
      800,
      shuffled ? "surprised" : "",
    );
    this.announce(listOutfit(this.worn));
  }

  /** How many times in a row, so that being poked too often makes him dizzy. */
  poke() {
    this.timers.set("poke", () => (this.pokes = 0), 1600);
    const moods = ["laugh", "silly", "dizzy"] as const;
    const mood = moods[Math.min(this.pokes++, 2)];
    sound.play({ name: "poke", times: this.pokes });
    this.react(mood, this.pokes > 2 ? 1700 : 1100);
    return this.pokes;
  }

  private wave() {
    sound.play({ name: "poke", times: 1 });
    this.react("wink", 1200);
    const { hand } = this.arms;
    if (this.media.still.matches || this.strike || hand === "chai") return;
    const raised = /^(open|peace|thumb)$/.test(hand);
    void this.fidgets.play(raised ? "wag" : "wave");
  }

  private toss() {
    if (!this.cargo.load) return;
    this.tapped = true;
    this.rig.swap("hint", "");
    this.cargo.toss();
  }

  nightfall(dark: boolean) {
    this.react(dark ? "sleepy" : "surprised", 1300);
  }

  /** You copied my address. */
  celebrate() {
    this.point("email");
    if (!this.cargo.flipped) this.toss();
    this.react("laugh", 1500, "love");
    this.pose("raised", 1300);
  }

  /* What the page tells him. */

  point(id: string) {
    const page = this.place.page;
    if (
      id === this.active &&
      (this.cargo.load || page === "writing" || page === "experience")
    )
      return;
    this.active = id;
    this.highlight(id);
    if (page === "writing") {
      this.cargo.pullBook(id);
      this.settle(120);
    } else if (page === "experience") {
      if (isJob(id)) this.showJob(id);
    } else {
      this.cargo.carry(isThing(id) ? id : "");
      if (page === "contact") {
        this.timers.clear("strike");
        this.strike = "";
        this.hint();
        this.paint();
      }
      this.settle(120);
    }
  }

  /** Point once you have settled on something. Without an id it only forgets the last plan. */
  pointSoon(id?: string) {
    this.timers.clear("point");
    if (id) this.timers.set("point", () => this.point(id), 90);
  }

  /** You stopped pointing. On the contact page he goes back to saying hi. */
  letGo() {
    this.timers.clear("point");
    if (this.place.page === "contact" && this.active)
      this.timers.set("point", () => this.point(""), 900);
  }

  private highlight(id: string) {
    // React marks the chosen job itself.
    if (this.place.page === "experience") return;
    for (const item of this.view.querySelectorAll<HTMLElement>("[data-item]"))
      item.classList.toggle("on", item.dataset.item === id);
  }

  private setJob(id: JobId) {
    if (id === this.job) return;
    this.job = id;
    this.changed("job");
  }

  private showJob(id: JobId) {
    this.setJob(id);
    this.paint();
    for (const mark of this.rig
      .part("env")
      .querySelectorAll<SVGGElement>(".piece:not(.leaving) [data-job]")) {
      const on = mark.dataset.job === id;
      mark.classList.toggle("on", on);
      const tick = mark.querySelector("path");
      tick?.setAttribute("stroke", on ? red : ink);
      tick?.setAttribute("stroke-width", on ? "4" : "2.6");
    }
    this.rig.move("measure", placements(this.look()).measure);
  }

  /** Pointing at a link to a room makes him change for it. */
  peek(room: Room | null) {
    this.timers.clear("peek");
    if (this.chosen || this.place.page !== "home" || this.preview === room)
      return;
    this.timers.set(
      "peek",
      () => {
        if (this.chosen || this.place.page !== "home") return;
        this.preview = room;
        this.paint();
      },
      room ? 85 : 125,
    );
  }

  /** You did something. Left alone at home he gets a chai, then nods off. Elsewhere he just nods off; never while you read. */
  stir() {
    this.timers.clear("idle");
    const { page } = this.place;
    const home = page === "home";
    if (this.idle !== "no") {
      const slept = this.idle === "asleep";
      this.idle = "no";
      if (home) this.paint({ quiet: true });
      if (slept) this.react("surprised", 800);
      else this.settle();
    }
    if (
      this.media.still.matches ||
      // Somebody has to hold the torch.
      page === "torch" ||
      page === "essay" ||
      page === "story" ||
      page === "lesson"
    )
      return;
    const rest = (idle: "tea" | "asleep") => {
      if (document.hidden) return;
      this.idle = idle;
      if (idle === "tea") this.relaxed = true;
      if (home) this.paint({ quiet: true });
      this.settle();
    };
    this.timers.set(
      "idle",
      () => {
        if (!home) return rest("asleep");
        rest("tea");
        this.timers.set("idle", () => rest("asleep"), 48000);
      },
      home ? 26000 : 32000,
    );
  }

  press(dataset: DOMStringMap) {
    if (dataset.act === "wave") this.wave();
    else if (dataset.act === "toss") {
      sound.play({ name: this.media.still.matches ? "card" : "toss" });
      this.toss();
    } else if (dataset.act === "poke") this.poke();
    else if (dataset.job) this.point(dataset.job);
    else if (dataset.part && isPart(dataset.part)) {
      // His wardrobe is at home.
      if (this.place.page === "home") this.dress(dataset.part);
      else this.poke();
    }
  }

  motionChanged() {
    if (this.media.still.matches) {
      this.timers.clear("fidget");
      void this.takePose(this.stance, 0);
      for (const animation of this.picture.getAnimations({ subtree: true }))
        if (Number.isFinite(animation.effect?.getComputedTiming().endTime))
          animation.finish();
    } else this.fidgets.restless();
    this.gaze.rest();
  }

  /** He turns a page as you get further, and is glad when you finish. */
  readTo(progress: number, distance: number) {
    const leaf = Math.floor(progress * 6);
    if (leaf !== this.leaf && !this.media.still.matches)
      this.rig
        .find("leaf")
        ?.animate([{ transform: "scaleX(1)" }, { transform: "scaleX(-1)" }], {
          duration: 380,
          direction: leaf > this.leaf ? "normal" : "reverse",
          easing: "ease-in-out",
        });
    this.leaf = leaf;
    if (this.finished || progress <= 0.985 || distance <= 200) return;
    this.finished = true;
    this.react("laugh", 1500, "love");
  }
}
