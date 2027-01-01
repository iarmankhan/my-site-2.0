"use client";

import { companion, useCompanion } from "@/character/companion";
import { Mark } from "@/components/site/mark";
import { experience } from "@/data/experience";

const useJob = () => useCompanion().job ?? experience[0].id;

/** On a phone, before the room is opened: the job he is as tall as. */
export function JobLine() {
  const job = useJob();
  const { company, role, dates } = experience.find(({ id }) => id === job)!;
  return (
    <p className="door-line phone-only">
      <b>{company}</b>, {role}
      <br />
      {dates}
    </p>
  );
}

/** Pick a job and he goes back to that height. */
export function Jobs() {
  const current = useJob();
  return (
    <ol className="jobs">
      {experience.map(({ id, company, role, dates, description, url }) => (
        <li
          key={id}
          className={id === current ? "job on" : "job"}
          data-item={id}
          onClick={() => companion.pointToJob(id)}
        >
          <span>{dates}</span>
          <div>
            <button type="button" aria-pressed={id === current}>
              <Mark when="current">{company}</Mark>
            </button>
            <p className="role">{role}</p>
            <p>
              {description}
              {url && (
                <>
                  {" "}
                  <a href={url} target="_blank" rel="noopener">
                    <Mark>{new URL(url).hostname.replace("www.", "")}</Mark>
                  </a>
                </>
              )}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}
