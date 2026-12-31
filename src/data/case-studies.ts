export type CaseStudyId = "production-ai" | "backend-platform";

export interface CaseStudy {
  slug: CaseStudyId;
  name: string;
  line: string;
  story: { heading: string; paragraphs: string[] }[];
}

export const caseStudies: CaseStudy[] = [
  {
    slug: "production-ai",
    name: "AI inside the staff tools",
    line: "Staff at Somethings can ask questions about platform data in plain language, and get suggested replies that match the tone.",
    story: [
      {
        heading: "The problem",
        paragraphs: [
          "Somethings is a teen mental health product. Staff needed a faster way to find things on the platform, and help preparing their replies, without leaving the product they already work in.",
        ],
      },
      {
        heading: "What I decided",
        paragraphs: [
          "I put the AI into the workflow staff already had, so it could use the context that was already there.",
          "That became two features. In one, you ask about platform data in plain language and it finds the answer. I built it with LangGraph, LangChain and Vertex AI. The other suggests personalized replies that match the tone, and I built the system that collects the context for it.",
        ],
      },
      {
        heading: "How it turned out",
        paragraphs: ["Both shipped in the product."],
      },
    ],
  },
  {
    slug: "backend-platform",
    name: "A shared backend foundation",
    line: "I proposed and built the NestJS base that all new backend features at Somethings are built on.",
    story: [
      {
        heading: "The problem",
        paragraphs: [
          "New backend work needed a place that would be easy to maintain. We already had APIs running, and I didn’t want us to have to move all of them at once to get there.",
        ],
      },
      {
        heading: "What I decided",
        paragraphs: [
          "I proposed a new repository, the team agreed, and I built it. All new backend work goes there. The old routes keep running next to it and move over in stages.",
          "It has the logging, tracing, environment setup and audit logs built in. Access is based on roles and checked with a decorator on the code it protects. I also made CLIs that generate the policies, so the team doesn’t write them by hand.",
        ],
      },
      {
        heading: "How it turned out",
        paragraphs: [
          "The whole engineering team works in it now, and every new backend feature is built there. The existing APIs are still moving over.",
        ],
      },
    ],
  },
];

export const getCaseStudy = (slug: string) =>
  caseStudies.find((study) => study.slug === slug);
