import { Jobs, JobLine } from "@/components/jobs";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Experience",
  description: "Where I’ve worked and what I’ve been up to.",
  path: "/experience",
});

export default function ExperiencePage() {
  return (
    <>
      <h1 tabIndex={-1}>Experience</h1>
      <JobLine />
      <p className="aside">
        Each mark on the wall is how tall he was when a job ended.
      </p>
      <Jobs />
    </>
  );
}
