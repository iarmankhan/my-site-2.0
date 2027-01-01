import { CopyEmail } from "@/components/copy-email";
import { Mark } from "@/components/site/mark";
import { contacts } from "@/data/contact";
import { roomLines } from "@/data/copy";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Contact",
  description: roomLines.contact,
  path: "/contact",
});

export default function ContactPage() {
  return (
    <>
      <h1 tabIndex={-1}>Say hi</h1>
      <p className="door-line phone-only">{roomLines.contact}</p>
      <p className="aside">Pick whichever is easiest for you.</p>
      <ul className="ways">
        {contacts.map(({ id, name, href, text }) => (
          <li key={id}>
            <a
              className="entry"
              data-item={id}
              href={href}
              {...(id === "email" ? {} : { target: "_blank", rel: "noopener" })}
            >
              <b>
                <Mark when="current">{name}</Mark>
              </b>
              <small id={`contact-${id}`}>{text}</small>
            </a>
            {id === "email" && <CopyEmail email={text} />}
          </li>
        ))}
      </ul>
    </>
  );
}
