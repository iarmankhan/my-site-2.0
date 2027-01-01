"use client";

import {
  Children,
  cloneElement,
  isValidElement,
  useRef,
  type ComponentProps,
  type ReactNode,
} from "react";
import { CopyButton } from "@/components/copy-button";
import { readPlan } from "@/lib/query-plan";
import { getTextContent } from "@/lib/text-content";
import { useCopy } from "@/lib/use-copy";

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
  if (!plan) return <pre {...props} className="more-right" />;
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
        <pre {...props} className="more-right" tabIndex={0} />
      </details>
    </figure>
  );
}

function CodeBlock(props: PreProps) {
  const { result, copy } = useCopy();
  const code = useRef<HTMLPreElement>(null);

  return (
    <div className="code-block">
      <CopyButton
        className="code-copy"
        result={result}
        onClick={() =>
          copy(getTextContent(props.children).trimEnd(), code.current)
        }
      />
      <pre {...props} ref={code} />
    </div>
  );
}
