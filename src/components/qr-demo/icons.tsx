const LINES = {
  alignment: "M2.75 2.75h10.5v10.5H2.75zM8 7.9v.2",
  camera:
    "M2 5.25h2.6l1.1-1.75h4.6l1.1 1.75H14v7.75H2zM8 6.75a2.25 2.25 0 1 0 0 4.5 2.25 2.25 0 0 0 0-4.5",
  check: "M4.25 8.25 7 11l4.75-5.75",
  corner: "M2.75 2.75h10.5v10.5H2.75zM6.5 6.5h3v3h-3z",
  crack: "M9.25 1.75 4 8.75h3.75L6.75 14.25 12 7.25H8.25z",
  cross: "m5 5 6 6M11 5l-6 6",
  dots: "M4 4v.01M8 4v.01M12 4v.01M4 8v.01M8 8v.01M12 8v.01M4 12v.01M8 12v.01M12 12v.01",
  eraser:
    "M6 13.25 2.5 9.75a1 1 0 0 1 0-1.4l5.6-5.6a1 1 0 0 1 1.4 0l3.75 3.75a1 1 0 0 1 0 1.4L7.9 13.25zM5.1 5.75l5.15 5.15M7.9 13.25h5.6",
  eye: "M1.5 8S3.9 3.75 8 3.75 14.5 8 14.5 8 12.1 12.25 8 12.25 1.5 8 1.5 8M8 6.25a1.75 1.75 0 1 0 0 3.5 1.75 1.75 0 0 0 0-3.5",
  link: "M6.75 9.25a2.6 2.6 0 0 0 3.7 0l2.3-2.3a2.6 2.6 0 0 0-3.7-3.7l-.8.8M9.25 6.75a2.6 2.6 0 0 0-3.7 0l-2.3 2.3a2.6 2.6 0 0 0 3.7 3.7l.8-.8",
  marker: "m10.5 2.5 3 3-7.25 7.25-3.75.75.75-3.75zM8.75 4.25l3 3",
  reset: "M2.75 2.75v3.5h3.5M3 6.25A5.25 5.25 0 1 1 2.75 8.5",
  scribble: "M2 9.5C3.5 4 6 3.5 6 6.5S3.75 12 6 12s3-7 5-7 .5 5 3 4",
  square: "M3.25 3.25h9.5v9.5h-9.5z",
  wait: "M5 8h6",
} as const;

export type IconName = keyof typeof LINES;

export function Icon({ name, solid }: { name: IconName; solid?: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="qr-demo-icon">
      <path
        d={LINES[name]}
        fill={solid ? "currentColor" : "none"}
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={name === "dots" ? 1.6 : 1.35}
      />
    </svg>
  );
}
