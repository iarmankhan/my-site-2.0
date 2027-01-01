const GRAIN = "/tiny-grain.png";
const SIZE = 100;
const tile = {
  width: SIZE,
  height: SIZE,
  patternUnits: "userSpaceOnUse",
} as const;

/** Cloth and hair for every drawing on the page. They refer to these by id. */
export const Patterns = () => (
  <svg width="0" height="0" className="absolute" aria-hidden="true">
    <defs>
      <pattern id="tiny-grain" {...tile}>
        <image width={SIZE} height={SIZE} href={GRAIN} />
      </pattern>
      {[
        { id: "tiny-locks", color: "#322e38" },
        { id: "tiny-cotton", color: "#373744" },
        { id: "tiny-jeans", color: "var(--denim)" },
      ].map(({ id, color }) => (
        <pattern key={id} id={id} {...tile}>
          <rect width={SIZE} height={SIZE} fill={color} />
          <rect width={SIZE} height={SIZE} fill="url(#tiny-grain)" />
        </pattern>
      ))}
      <pattern
        id="tiny-hatch"
        width="4"
        height="6"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(32)"
      >
        <path d="M1 0v5" stroke="#262137" strokeWidth=".95" opacity=".45" />
      </pattern>
      <pattern
        id="tiny-stitches"
        width="13"
        height="12"
        patternUnits="userSpaceOnUse"
      >
        <path
          d="m3 3 3 4 3-4"
          fill="none"
          stroke="#fffae4"
          strokeWidth="1.25"
          opacity=".46"
        />
      </pattern>
    </defs>
  </svg>
);
