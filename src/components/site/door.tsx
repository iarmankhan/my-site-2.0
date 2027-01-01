"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, type ComponentProps } from "react";

/**
 * Goes to an address on this site. Opening or shutting the door of the page you
 * are on changes only its query, so that stays in the browser. The router would
 * also skip it after a direct visit to the open page.
 */
export function useGo() {
  const router = useRouter();
  return useCallback(
    (href: string) => {
      const { pathname } = new URL(href, window.location.href);
      if (pathname === window.location.pathname)
        window.history.pushState(null, "", href);
      else router.push(href);
    },
    [router],
  );
}

/** A link that opens or shuts a room on a phone. */
export function DoorLink({
  href,
  ...props
}: ComponentProps<typeof Link> & { href: string }) {
  const go = useGo();
  return (
    <Link
      href={href}
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey) return;
        event.preventDefault();
        go(href);
      }}
      {...props}
    />
  );
}
