import type { MetadataRoute } from "next";
import { getSiteUrl, LAST_REVIEWED_ISO } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const site = getSiteUrl();
  const lastModified = new Date(`${LAST_REVIEWED_ISO}T00:00:00+05:30`);

  const pages: Array<{
    path: string;
    priority: number;
    changeFrequency: "weekly" | "monthly" | "yearly";
  }> = [
    { path: "/", priority: 1, changeFrequency: "weekly" },
    { path: "/kaise-kam-karta-hai", priority: 0.8, changeFrequency: "monthly" },
    { path: "/suraksha", priority: 0.7, changeFrequency: "monthly" },
    { path: "/madad", priority: 0.7, changeFrequency: "monthly" },
    { path: "/privacy", priority: 0.4, changeFrequency: "yearly" },
    { path: "/case", priority: 0.9, changeFrequency: "monthly" },
  ];

  const entry = (
    path: string,
    priority: number,
    changeFrequency: "weekly" | "monthly" | "yearly",
    languages?: Record<string, string>,
  ) => ({
    url: `${site}${path === "/" ? "" : path}`,
    lastModified,
    changeFrequency,
    priority,
    ...(languages ? { alternates: { languages } } : {}),
  });

  return [
    ...pages.flatMap((page) => {
      const hiPath = page.path === "/" ? "/" : page.path;
      const enPath = page.path === "/" ? "/en" : `/en${page.path}`;
      const languages = {
        "hi-IN": `${site}${hiPath === "/" ? "" : hiPath}`,
        "en-IN": `${site}${enPath}`,
      };
      return [
        entry(page.path, page.priority, page.changeFrequency, languages),
        entry(enPath, page.priority, page.changeFrequency, languages),
      ];
    }),
  ];
}
