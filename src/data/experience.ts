export type JobId =
  | "somethings"
  | "toplegal"
  | "propelius"
  | "zypac"
  | "unofox";

export interface Experience {
  id: JobId;
  company: string;
  role: string;
  dates: string;
  description: string;
  url?: string;
}

/** Newest first. */
export const experience: Experience[] = [
  {
    id: "somethings",
    company: "Somethings",
    role: "Founding Principal Engineer",
    dates: "May 2024 to now",
    description:
      "I built the React Native app, the backend and the staff dashboards from the beginning. Since then I’ve worked on the platform underneath them and the AI features.",
    url: "https://www.somethings.com/",
  },
  {
    id: "toplegal",
    company: "TopLegal",
    role: "Full Stack Engineer & Engineering Lead",
    dates: "May 2023 to May 2024",
    description:
      "I built a system that analyzes contracts, a Neo4j graph of legal entities, and an editor where people could work on a document together. I also led a team of six.",
    url: "https://top.legal/",
  },
  {
    id: "propelius",
    company: "Propelius Technologies",
    role: "Full Stack Engineer, then Technical Lead",
    dates: "Dec 2020 to Apr 2023",
    description:
      "I built a CRM from scratch in Next.js and dashboards for online shops. I became technical lead in December 2021.",
    url: "https://propelius.tech/",
  },
  {
    id: "zypac",
    company: "Zypac Infotech",
    role: "Full Stack Engineer",
    dates: "May 2019 to Nov 2020",
    description:
      "I built full-stack web apps, plus custom WordPress and WooCommerce plugins.",
  },
  {
    id: "unofox",
    company: "Unofox Pvt. Ltd.",
    role: "Backend Engineer",
    dates: "Aug 2018 to Jan 2019",
    description:
      "I built REST APIs for finance apps and the frontend for B2B marketplaces.",
  },
];
