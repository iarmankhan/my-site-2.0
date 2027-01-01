import Link from "next/link";

interface Props {
  href: string;
  title: string;
  line?: string;
  label?: string;
}

/** How every essay, story and lesson ends. */
export const ReadNext = ({ href, title, line, label = "Read next" }: Props) => (
  <div className="next">
    <p>{label}</p>
    <Link href={href}>
      <b>
        {title}
        {/* Joined to the last word, so it never starts a line. */}
        {"\u2060"}
        <span className="step-arrow" />
      </b>
      {line && <small>{line}</small>}
    </Link>
  </div>
);
