/** Inputs that take no letters, such as the sliders in an essay. */
const LETTERLESS = ["range", "checkbox", "radio", "button", "color"];

/** Whether a key goes into a field, so that it is not a shortcut. */
export function isTyping(target: EventTarget | null) {
  if (target instanceof HTMLInputElement)
    return !LETTERLESS.includes(target.type);
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || target.matches("textarea, select"))
  );
}
