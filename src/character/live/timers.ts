/** Timeouts by name, so that a new one replaces the old and all can be stopped together. */
export class Timers {
  private readonly ids = new Map<string, number>();

  set(name: string, run: () => void, ms: number) {
    this.clear(name);
    this.ids.set(
      name,
      window.setTimeout(() => {
        this.ids.delete(name);
        run();
      }, ms),
    );
  }

  clear(...names: string[]) {
    for (const name of names) {
      window.clearTimeout(this.ids.get(name));
      this.ids.delete(name);
    }
  }

  clearAll() {
    this.clear(...this.ids.keys());
  }
}

export const pause = (ms: number) =>
  new Promise<void>((resolve) => window.setTimeout(resolve, ms));
