import { NextResponse } from "next/server";
import { ORIGINAL_ARTICLES } from "@/data/demoContent";
import { SEED_ARTICLES } from "@/data/seedArticles";

export const dynamic = "force-dynamic";

const BASE_URL = "https://zestfeedx.com";

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function isIndexableNewsItem(art: any): boolean {
  const words = (art.content || art.content_en || art.content_hi || "").trim().split(/\s+/).length;
  return words >= 200;
}

export async function GET() {
  const cutoffMs = Date.now() - 48 * 60 * 60 * 1000;
  const seen = new Set<string>();
  const urls: string[] = [];

  const candidates = [
    ...ORIGINAL_ARTICLES.map((a) => ({
      slug: a.slug,
      title: a.title,
      published_at: a.published_at,
      language: a.language || "en",
      original: true,
    })),
    ...SEED_ARTICLES.filter(isIndexableNewsItem).map((a) => ({
      slug: a.slug,
      title: a.language === "hi" ? (a.title_hi || a.title) : (a.title_en || a.title),
      published_at: a.published_at,
      language: a.language === "hi" || /[\u0900-\u097F]/.test(a.title || "") ? "hi" : "en",
      original: true,
    })),
  ];

  for (const item of candidates) {
    if (!item.slug || !item.published_at) continue;
    const pubMs = new Date(item.published_at).getTime();
    if (Number.isNaN(pubMs) || pubMs < cutoffMs) continue;
    const url = `${BASE_URL}/article/${item.slug}/`;
    if (seen.has(url)) continue;
    seen.add(url);

    const pubIso = new Date(pubMs).toISOString();
    urls.push(`  <url>
    <loc>${escapeXml(url)}</loc>
    <news:news>
      <news:publication>
        <news:name>ZestFeedX</news:name>
        <news:language>${item.language}</news:language>
      </news:publication>
      <news:publication_date>${pubIso}</news:publication_date>
      <news:title>${escapeXml(item.title || "")}</news:title>
    </news:news>
  </url>`);
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${urls.join("\n")}
</urlset>`;

  return new NextResponse(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
}
