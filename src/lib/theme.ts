const KEY = "theme";
const DARK = "(prefers-color-scheme: dark)";

const listeners = new Set<() => void>();
const root = () => document.documentElement;

function chosen() {
  try {
    return localStorage.getItem(KEY);
  } catch {
    // Without storage the choice lasts as long as the page.
    return null;
  }
}

function apply(dark: boolean) {
  root().classList.toggle("dark", dark);
  for (const listener of listeners) listener();
}

/** Dark or light, as the script in the head first set it. Follows the system until you choose. */
export const theme = {
  isDark: () => root().classList.contains("dark"),
  set(dark: boolean) {
    apply(dark);
    try {
      localStorage.setItem(KEY, dark ? "dark" : "light");
    } catch {
      // See chosen().
    }
  },
  subscribe(listener: () => void) {
    const system = window.matchMedia(DARK);
    const follow = () => {
      if (!chosen()) apply(system.matches);
    };
    listeners.add(listener);
    system.addEventListener("change", follow);
    return () => {
      listeners.delete(listener);
      system.removeEventListener("change", follow);
    };
  },
};

/** Runs in the head before anything is painted. */
export const themeScript = `var t;try{t=localStorage.getItem("${KEY}")}catch(e){}if(t==="dark"||t!=="light"&&matchMedia("${DARK}").matches)document.documentElement.classList.add("dark");`;
