const KEY = "zen";
const root = () => document.documentElement;
const listeners = new Set<() => void>();

function show(mode: "new" | "on" | null) {
  if (mode) root().dataset.zen = mode;
  else delete root().dataset.zen;
  for (const listener of listeners) listener();
}

/**
 * Zen mode: an essay with nothing around it. This is only your choice, as the
 * script in the head first set it. What it does, and that it does nothing
 * outside the essays, is in zen.css.
 */
export const zen = {
  isOn: () => root().dataset.zen !== undefined,
  /** It starts out "new", which shows how to leave. */
  set(on: boolean) {
    show(on ? "new" : null);
    try {
      localStorage.setItem(KEY, on ? "on" : "off");
    } catch {
      // Without storage the choice lasts as long as the page.
    }
  },
  /** You have seen how to leave. */
  settle() {
    if (root().dataset.zen === "new") show("on");
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};

/** Runs in the head, so a remembered choice never shows the other layout first. */
export const zenScript = `try{if(localStorage.getItem("${KEY}")==="on")document.documentElement.dataset.zen="on"}catch(e){}`;
