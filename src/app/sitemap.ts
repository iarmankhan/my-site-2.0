import type { MetadataRoute } from "next";
import { essays } from "#velite";
import { lessons } from "@/lessons";
import { absoluteUrl } from "@/lib/seo";
import { caseStudies } from "@/data/case-studies";
import { pieces } from "@/data/work";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const publishedEssays = essays.filter((e) => !e.draft);
  const latestPublishedAt =
    publishedEssays.length > 0
      ? new Date(
          Math.max(...publishedEssays.map((e) => new Date(e.date).getTime())),
        )
      : new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: absoluteUrl("/"),
      lastModified: latestPublishedAt,
      changeFrequency: "monthly",
      priority: 1,
    },
    {
      url: absoluteUrl("/writing"),
      lastModified: latestPublishedAt,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: absoluteUrl("/lessons"),
      lastModified: new Date(lessons[0].concept.lesson.date),
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: absoluteUrl("/projects"),
      lastModified: latestPublishedAt,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: absoluteUrl("/experience"),
      lastModified: latestPublishedAt,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: absoluteUrl("/contact"),
      changeFrequency: "yearly",
      priority: 0.5,
    },
    {
      url: absoluteUrl("/playground/properties-by-hand"),
      lastModified: new Date("2026-12-29"),
      changeFrequency: "yearly",
      priority: 0.6,
    },
  ];

  const essayRoutes: MetadataRoute.Sitemap = publishedEssays.map((e) => ({
    url: absoluteUrl(`/writing/${e.slug}`),
    lastModified: new Date(e.date),
    changeFrequency: "yearly",
    priority: 0.6,
  }));

  // The story of a case study says more than its picture in the gallery.
  const pieceRoutes: MetadataRoute.Sitemap = pieces
    .filter(({ kind }) => kind !== "study")
    .map(({ slug }) => ({
      url: absoluteUrl(`/projects/${slug}`),
      changeFrequency: "yearly",
      priority: 0.5,
    }));

  const workRoutes: MetadataRoute.Sitemap = caseStudies.map(({ slug }) => ({
    url: absoluteUrl(`/work/${slug}`),
    changeFrequency: "yearly",
    priority: 0.8,
  }));

  const lessonRoutes: MetadataRoute.Sitemap = lessons.map(
    ({ slug, concept }) => ({
      url: absoluteUrl(`/lessons/${slug}`),
      lastModified: new Date(concept.lesson.date),
      changeFrequency: "yearly",
      priority: 0.7,
    }),
  );

  return [...staticRoutes, ...workRoutes, ...pieceRoutes, ...lessonRoutes, ...essayRoutes];
}
