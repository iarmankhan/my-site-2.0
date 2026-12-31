import { useSyncExternalStore } from "react";
import type { JobId } from "@/data/experience";
import type { Place } from "@/lib/places";
import type { Tiny } from "./live/tiny";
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
  private tiny?: Tiny;
  private place?: Place;
  private snapshot = asleep;
  private readonly listeners = new Set<() => void>();

  wakeUp(tiny: Tiny) {
    this.tiny = tiny;
    if (this.place) tiny.arrive(this.place);
  }
  sleep() {
    this.tiny = undefined;
  }

  arrive(place: Place) {
    this.place = place;
    if (this.tiny) this.tiny.arrive(place);
    else this.publish({ job: null });
  }
  /** What is on his head, so that the deck can start with it. */
  get carrying() {
    return this.tiny?.load ?? "";
  }
  point(id: string) {
    this.tiny?.point(id);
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
