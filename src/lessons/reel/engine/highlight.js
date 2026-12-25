import { letters, SYNTAX } from './theme.js';

const plain = SYNTAX.punctuation;

/**
 * One style per character. `hues` maps a custom property or an exact value token ('200px', '1rem + 8vw')
 * to the hue it owns on the stage.
 */
export function highlight(text, hues = {}) {
  const styles = Array(text.length).fill(plain);
  const paint = (from, to, style) => styles.fill(style, from, to);
  const owned = (token, fallback) => (hues[token] ? { color: letters(hues[token]), ...SYNTAX.owned } : fallback);

  const value = (from, to) => {
    const source = text.slice(from, to);
    for (const match of source.matchAll(/--[\w-]*|#[\da-fA-F]+|[a-zA-Z][\w-]*(\()?|-?(?:\d*\.)?\d+(?:[a-z]+|%)?/g)) {
      const at = from + match.index;
      const [token, call] = match;
      if (call) paint(at, at + token.length - 1, SYNTAX.call);
      else paint(at, at + token.length, owned(token, SYNTAX.value));
    }
    for (const token of Object.keys(hues)) {
      if (!token.includes(' ')) continue;
      const found = source.indexOf(token);
      if (found >= 0) paint(from + found, from + found + token.length, owned(token));
    }
  };

  let at = 0;
  while (at < text.length) {
    if (/[\s{}]/.test(text[at])) {
      at++;
      continue;
    }
    // A statement runs to its own ';', to the '{' that opens it, or to the '}' that closes its parent.
    let end = at;
    while (end < text.length && !';{}'.includes(text[end])) end++;
    const lineEnd = text.indexOf('\n', at) < 0 ? text.length : text.indexOf('\n', at);
    const statement = text.slice(at, end);
    if (statement[0] === '@') {
      const keyword = /^@[\w-]*/.exec(statement)[0].length;
      paint(at, at + keyword, SYNTAX.at);
      for (const m of statement.matchAll(/\(([\w-]+)(?=:)/g)) paint(at + m.index + 1, at + m.index + 1 + m[1].length, SYNTAX.property);
      const colon = statement.indexOf(':');
      if (colon > 0) value(at + colon, end);
    } else if (text[end] === '{' || /^[.#&]/.test(statement)) {
      const stop = Math.min(end, lineEnd);
      paint(at, stop, SYNTAX.selector);
      for (const token of Object.keys(hues)) {
        const found = /^[.:]/.test(token) ? statement.indexOf(token) : -1;
        if (found >= 0) paint(at + found, at + found + token.length, owned(token));
      }
      end = stop;
    } else {
      const colon = statement.indexOf(':');
      const name = colon < 0 ? statement : statement.slice(0, colon);
      paint(at, at + name.length, owned(name, SYNTAX.property));
      if (colon >= 0) value(at + colon, end);
    }
    at = Math.max(end, at + 1);
  }
  return styles;
}
