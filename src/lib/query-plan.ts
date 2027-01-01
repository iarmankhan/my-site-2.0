/** What to look at first in the output of EXPLAIN ANALYZE. */
export interface QueryPlan {
  scan: string;
  facts: { label: string; value: string }[];
  time?: string;
}

const NODE = /^(\s*)(?:->\s+)?(\S.*?)\s{2,}\(/;
const FACT = /^\s*(Index Cond|Filter|Rows Removed by Filter): (.+)$/;

/** Reads the deepest scan, its condition and the time. Undefined for text that is not a whole plan. */
export function readPlan(text: string): QueryPlan | undefined {
  const lines = text.trimEnd().split("\n");
  const scans = lines.flatMap((line, at) => {
    const [, indent, name] = NODE.exec(line) ?? [];
    return name && /\bScan\b/.test(name)
      ? [{ at, name, depth: indent.length }]
      : [];
  });
  if (scans.length === 0) return undefined;
  const deepest = scans.reduce((a, b) => (b.depth > a.depth ? b : a));

  const below = lines.slice(deepest.at + 1);
  const end = below.findIndex((line) => /^\s*->|^\S/.test(line));
  const facts = (end < 0 ? below : below.slice(0, end)).flatMap((line) => {
    const [, label, value] = FACT.exec(line) ?? [];
    return label ? [{ label, value }] : [];
  });
  if (facts.length === 0) return undefined;
  return {
    scan: deepest.name,
    facts,
    time: /^Execution Time: (.+)$/m.exec(text)?.[1],
  };
}
