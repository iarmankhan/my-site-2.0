import { useSyncExternalStore } from "react";
import type { JobId } from "@/data/experience";
import { pieces, type PieceId } from "@/data/work";
import type { Place } from "@/lib/places";
import type { Tiny } from "./live/tiny";
import type { TorchLight } from "./torch";
import type { Outfit, WardrobeButton } from "./wardrobe";

/** What the rest of the page shows about him. */
interface Snapshot {
  /** The job you point at. The first one until you do. */
  job: JobId | null;
  /** What he has on, once he is awake. */
  worn: Outfit | null;
  /** For screen readers. */
  announcement: string;
}

const asleep: Snapshot = { job: null, worn: null, announcement: "" };

/**
 * The line between the page and Tiny. He loads after the page does, so
 * everything here works without him: places are remembered until he wakes up,
 * and the rest is skipped.
 */
class Companion {
  /** What the torch is on, or was when you last left it. He takes that to the gallery. */
  lit: PieceId = pieces[0].slug;
  private tiny?: Tiny;
  private place?: Place;
  private light: TorchLight | null = null;
  private snapshot = asleep;
  private readonly listeners = new Set<() => void>();

  wakeUp(tiny: Tiny) {
    this.tiny = tiny;
    tiny.shine(this.light);
    if (this.place) tiny.arrive(this.place, this.lit);
  }
  sleep() {
    this.tiny = undefined;
  }

  arrive(place: Place) {
    this.place = place;
    if (this.tiny) this.tiny.arrive(place, this.lit);
    else this.publish({ job: null });
  }
  /** What is on his head, so that the torch can start there. */
  get carrying() {
    return this.tiny?.load ?? "";
  }
  point(id: string) {
    this.tiny?.point(id);
  }
  /** He points the torch, or puts it away. */
  shine(light: TorchLight | null) {
    this.light = light;
    this.tiny?.shine(light);
  }
  pointToJob(job: JobId) {
    if (this.tiny) this.tiny.point(job);
    else this.publish({ job });
  }
  dress(button: WardrobeButton) {
    this.tiny?.dress(button);
  }
  react(...reaction: Parameters<Tiny["react"]>) {
    this.tiny?.react(...reaction);
  }
  celebrate() {
    this.tiny?.celebrate();
  }
  /** Zen mode is on or off: he leaves, or comes back. */
  stepAside() {
    this.tiny?.stepAside();
  }
  nightfall(dark: boolean) {
    this.tiny?.nightfall(dark);
  }

  publish(change: Partial<Snapshot>) {
    this.snapshot = { ...this.snapshot, ...change };
    for (const listener of this.listeners) listener();
  }
  readonly subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };
  readonly read = () => this.snapshot;
}

export const companion = new Companion();

export const useCompanion = () =>
  useSyncExternalStore(companion.subscribe, companion.read, () => asleep);
