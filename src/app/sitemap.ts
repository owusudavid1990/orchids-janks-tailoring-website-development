import type { MetadataRoute } from "next";
import { articles } from "@/lib/style-guide-articles";
import { SITE_URL, articleDatePublished } from "@/lib/seo";

const LASTMOD = new Date("2026-12-29");

export default function sitemap(): MetadataRoute.Sitemap {
  // Accessory product pages on this domain duplicate shop.jankstailoring.com.
  // They stay reachable for on-site checkout, but the shop URL is the canonical
  // product page, so they are omitted here.
  const primaryPages = [
    { path: "", priority: 1.0, changeFrequency: "weekly" as const },
    { path: "/services", priority: 0.9, changeFrequency: "monthly" as const },
    { path: "/wedding-suits", priority: 0.9, changeFrequency: "monthly" as const },
    { path: "/corporate-tailoring", priority: 0.9, changeFrequency: "monthly" as const },
    { path: "/book", priority: 0.9, changeFrequency: "monthly" as const },
    { path: "/style-guide", priority: 0.9, changeFrequency: "weekly" as const },
    { path: "/about", priority: 0.8, changeFrequency: "monthly" as const },
    { path: "/work", priority: 0.8, changeFrequency: "monthly" as const },
    { path: "/gallery", priority: 0.8, changeFrequency: "weekly" as const },
    { path: "/category", priority: 0.8, changeFrequency: "weekly" as const },
    { path: "/contact", priority: 0.8, changeFrequency: "monthly" as const },
    { path: "/fit-guide", priority: 0.7, changeFrequency: "monthly" as const },
    { path: "/category/ties", priority: 0.6, changeFrequency: "weekly" as const },
    { path: "/category/cufflinks", priority: 0.6, changeFrequency: "weekly" as const },
    { path: "/category/pocket-squares", priority: 0.6, changeFrequency: "weekly" as const },
  ];

  const legalPages = [
    "/privacy-policy",
    "/return-policy",
    "/shipping-policy",
    "/terms-of-service",
  ];

  return [
    ...primaryPages.map(({ path, priority, changeFrequency }) => ({
      url: `${SITE_URL}${path}`,
      lastModified: LASTMOD,
      changeFrequency,
      priority,
    })),
    ...articles.map(({ slug, date }) => ({
      url: `${SITE_URL}/style-guide/${slug}`,
      lastModified: articleDatePublished(date) ?? LASTMOD,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    ...legalPages.map((path) => ({
      url: `${SITE_URL}${path}`,
      lastModified: LASTMOD,
      changeFrequency: "yearly" as const,
      priority: 0.4,
    })),
  ];
}
