import type { Versions } from "@/lessons/types";

const NAMES = { chrome: "Chrome", edge: "Edge", firefox: "Firefox", safari: "Safari" } as const;
type Name = keyof typeof NAMES;

function Pill({ names, version }: { names: Name[]; version: string | null }) {
  const label = names.map((name) => NAMES[name]).join(" and ");
  return (
    <li data-none={version === null || undefined} title={version ? `${label} ${version} and later` : `Not in ${label} yet`}>
      {names.map((name) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={name} src={`/reel/icons/${name}.png`} width={16} height={16} alt="" />
      ))}
      <span className="sr-only">{version ? `${label} from version` : `${label}: not supported`}</span>
      {version ?? (
        <svg aria-hidden viewBox="0 0 28 28" width="12" height="12">
          <path d="M6 6L22 22M22 6L6 22" fill="none" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" />
        </svg>
      )}
    </li>
  );
}

/** The first version of each browser that has the feature, as the films show it. */
export function Support({ versions }: { versions: Versions }) {
  const { chrome, edge, firefox, safari } = versions;
  return (
    <ul className="lesson-support" aria-label="Browser support">
      {chrome === edge ? (
        <Pill names={["chrome", "edge"]} version={chrome} />
      ) : (
        <>
          <Pill names={["chrome"]} version={chrome} />
          <Pill names={["edge"]} version={edge} />
        </>
      )}
      <Pill names={["firefox"]} version={firefox} />
      <Pill names={["safari"]} version={safari} />
    </ul>
  );
}
