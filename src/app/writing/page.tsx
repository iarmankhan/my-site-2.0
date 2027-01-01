import Link from "next/link";
import { Mark } from "@/components/site/mark";
import { roomLines } from "@/data/copy";
import { getAllWriting } from "@/lib/content";
import { formatDay } from "@/lib/dates";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Writing",
  description: roomLines.writing,
  path: "/writing",
});

export default function WritingPage() {
  return (
    <>
      <h1 tabIndex={-1}>Writing</h1>
      <p className="door-line phone-only">{roomLines.writing}</p>
      <ul className="essays">
        {getAllWriting().map(({ type, data }) => {
          const date = (
            <time dateTime={data.date}>
              {formatDay(data.date, {
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
            </time>
          );
          return type === "essay" ? (
            <li key={data.slug}>
              <Link
                className="entry"
                data-item={data.slug}
                href={data.permalink}
              >
                {date}
                <b>
                  <Mark when="current">{data.title}</Mark>
                </b>
                <small>{data.description}</small>
              </Link>
            </li>
          ) : (
            <li key={data.slug} id={data.slug} className="entry">
              {date}
              <b>{data.title}</b>
              <div
                className="prose"
                dangerouslySetInnerHTML={{ __html: data.content }}
              />
            </li>
          );
        })}
      </ul>
    </>
  );
}
