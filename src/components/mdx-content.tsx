"use client";

import type { ComponentProps, ElementType } from "react";
import Link from "next/link";
import * as runtime from "react/jsx-runtime";
import { Code, Pre } from "@/components/essay/code";
import { Note } from "@/components/essay/note";
import { FontDemo } from "@/components/font-demo";
import { Mark } from "@/components/site/mark";

/** Headings link to themselves. Everything else is marked. */
function MdxLink({ href = "", children, ...props }: ComponentProps<"a">) {
  if (href.startsWith("#"))
    return (
      <a href={href} {...props}>
        {children}
      </a>
    );
  const words = <Mark>{children}</Mark>;
  if (href.startsWith("/"))
    return (
      <Link href={href} {...props}>
        {words}
      </Link>
    );
  const isExternal = /^https?:\/\//.test(href);
  return (
    <a
      href={href}
      {...(isExternal ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      {...props}
    >
      {words}
    </a>
  );
}

const useMDXComponent = (code: string) => {
  const fn = new Function(code);
  return fn({ ...runtime }).default;
};

interface MDXProps {
  code: string;
  components?: Record<string, ElementType>;
}

export function MDXContent({ code, components }: MDXProps) {
  const Component = useMDXComponent(code);
  return (
    <Component
      components={{
        a: MdxLink,
        code: Code,
        pre: Pre,
        Note,
        FontDemo,
        ...components,
      }}
    />
  );
}
