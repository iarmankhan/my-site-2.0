"use client";

import {
  Children,
  cloneElement,
  isValidElement,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import { readPlan } from "@/lib/query-plan";
import { getTextContent } from "@/lib/text-content";

type PreProps = ComponentProps<"pre"> & {
  "data-language"?: string;
};

/** Longer words may still break, or they would not fit on a phone. */
const LONGEST = 24;

/** Keeps `--flag` and `git-tidy` in one piece. A browser would break them after a hyphen. */
function keepWords(node: ReactNode): ReactNode {
  return Children.map(node, (child) => {
    if (typeof child === "string")
      return child.split(/(\s+)/).map((word, i) =>
        word.includes("-") && word.length <= LONGEST ? (
          <span key={i} className="whitespace-nowrap">
            {word}
          </span>
        ) : (
          word
        ),
      );
    if (isValidElement<{ children?: ReactNode }>(child))
      return cloneElement(child, undefined, keepWords(child.props.children));
    return child;
  });
}

export const Code = ({ children, ...props }: ComponentProps<"code">) => (
  <code {...props}>{keepWords(children)}</code>
);

/** Code to copy. Its long lines wrap. Output has no language: a query plan folds, anything else stays as it is. */
export function Pre(props: PreProps) {
  if (props["data-language"]) return <CodeBlock {...props} />;
  const plan = readPlan(getTextContent(props.children));
  if (!plan) return <pre {...props} />;
  return (
    <figure className="plan">
      <p className="scan">
        <b>{plan.scan}</b>
        {plan.time && <span>{plan.time}</span>}
      </p>
      <dl>
        {plan.facts.map(({ label, value }) => (
          <div key={label}>
            <dt>{label}</dt> <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <details>
        <summary>Full plan</summary>
        <pre {...props} tabIndex={0} />
      </details>
    </figure>
  );
}

function CodeBlock(props: PreProps) {
  const [copied, setCopied] = useState(false);

  async function copyCode() {
    await navigator.clipboard.writeText(
      getTextContent(props.children).trimEnd(),
    );
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1200);
  }

  return (
    <div className="code-block">
      <button
        type="button"
        className="code-copy"
        onClick={copyCode}
        aria-label={copied ? "Code copied" : "Copy code"}
      >
        {copied ? "Copied" : "Copy"}
      </button>
      <pre {...props} />
    </div>
  );
}
