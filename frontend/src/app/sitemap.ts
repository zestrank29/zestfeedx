import type { MetadataRoute } from "next";
import { ORIGINAL_ARTICLES } from "@/data/demoContent";
import { SEED_ARTICLES } from "@/data/seedArticles";
import { ALL_CATEGORIES } from "@/data/categories";

export const dynamic = "force-static";

const BASE_URL = "https://zestfeedx.com";

function toValidDate(value?: string): Date | undefined {
  if (!value) return undefined;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? undefined : d;
}

export default function sitemap(): MetadataRoute.Sitemap {
  const seen = new Set<string>();
  const entries: MetadataRoute.Sitemap = [];

  const add = (url: string, lastModified?: Date) => {
    if (seen.has(url)) return;
    seen.add(url);
    entries.push(lastModified ? { url, lastModified } : { url });
  };

  // Compute latest real article timestamp for section/home pages
  let latestArticleDate: Date | undefined;
  for (const a of [...SEED_ARTICLES, ...ORIGINAL_ARTICLES]) {
    const d = toValidDate((a as any).updated_at || a.published_at);
    if (d && (!latestArticleDate || d > latestArticleDate)) {
      latestArticleDate = d;
    }
  }

  // Core landing & language pages (exclude noindexed /en/ alias)
  add(`${BASE_URL}/`, latestArticleDate);
  add(`${BASE_URL}/hi/`, latestArticleDate);

  // Editorial & institutional pages (excluding noindexed/unavailable data pages)
  const staticPaths = [
    "/about/",
    "/contact/",
    "/editorial-policy/",
    "/fact-check/",
    "/corrections/",
    "/copyright-disclaimer/",
    "/privacy-policy/",
    "/terms/",
    "/advertise/",
    "/explainers/",
    "/author/pankhudi-sharma/",
    "/author/rohan-sen/",
  ];
  for (const p of staticPaths) {
    add(`${BASE_URL}${p}`);
  }

  // Category pages
  for (const cat of ALL_CATEGORIES) {
    add(`${BASE_URL}/category/${cat}/`, latestArticleDate);
  }

  // Original articles
  for (const art of ORIGINAL_ARTICLES) {
    if (!art.slug) continue;
    add(
      `${BASE_URL}/article/${art.slug}/`,
      toValidDate(art.updated_at || art.published_at)
    );
  }

  // Published news articles (only indexable >= 200 words)
  for (const art of SEED_ARTICLES) {
    if (!art.slug) continue;
    const rawBody = ((art as any).content || (art as any).content_en || (art as any).content_hi || "").trim();
    if (rawBody.split(/\s+/).length < 200) continue;
    add(
      `${BASE_URL}/article/${art.slug}/`,
      toValidDate((art as any).updated_at || art.published_at)
    );
  }

  return entries;
}
