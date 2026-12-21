import { SEED_ARTICLES } from "@/data/seedArticles";
import {
  ORIGINAL_ARTICLES,
  CURATED_BRIEFS,
  BREAKING_DISPATCH,
} from "@/data/demoContent";
import type { OriginalArticle, CuratedBrief } from "@/data/types";

function seedToSlimArticle(art: any): OriginalArticle {
  const isHi = art.language === "hi" || /[\u0900-\u097F]/.test(art.title || "");
  const cat = (art.category || "india").toLowerCase();
  const validCat = ["markets", "tech", "india", "world", "sports", "entertainment", "health", "explainers", "cricket", "festivals"].includes(cat)
    ? cat
    : cat === "politics" ? "india" : (cat === "ramayana" ? "festivals" : "markets");

  const contentMd = isHi ? (art.content_hi || art.content || "") : (art.content_en || art.content || "");
  const wordCount = contentMd.trim() ? contentMd.trim().split(/\s+/).length : 0;
  const readingTimeMins = wordCount > 0 ? Math.max(1, Math.round(wordCount / 200)) : 1;
  const authorName = (art.author_name && art.author_name !== "Pankhudi Sharma") ? art.author_name : "ZestFeedX Desk";

  return {
    id: `seed-${art.id}`,
    slug: art.slug,
    language: isHi ? "hi" : "en",
    title: isHi ? (art.title_hi || art.title) : (art.title_en || art.title),
    title_hi: art.title_hi || art.title,
    deck: isHi ? (art.summary_hi || art.summary || "") : (art.summary_en || art.summary || ""),
    deck_hi: art.summary_hi || art.summary || "",
    category: validCat as any,
    topic: art.topic,
    medical_reviewed: art.medical_reviewed,
    medical_reviewer_name: art.medical_reviewer_name,
    medical_reviewer_credentials: art.medical_reviewer_credentials,
    updated_at: art.updated_at,
    why_it_matters_today: art.why_it_matters_today,
    who_is_affected: art.who_is_affected,
    what_readers_are_searching_for: art.what_readers_are_searching_for,
    primary_source: art.primary_source,
    image_license: art.image_license,
    image_photographer: art.image_photographer,
    event_date: art.event_date,
    event_date_formatted: art.event_date_formatted,
    event_type: art.event_type,
    event_region: art.event_region,
    is_preview: art.is_preview,
    is_live_cricket: art.is_live_cricket,
    match_id: art.match_id,
    live_score: art.live_score,
    match_status: art.match_status,
    score_verified_at: art.score_verified_at,
    author: {
      id: "zestfeedx-desk",
      name: authorName,
      slug: "zestfeedx-desk",
      role: isHi ? "संपादकीय डेस्क" : "Editorial Desk",
      bio: "",
      avatar: "/google-news/square-logo-512.png",
      email: "news@zestfeedx.com",
    },
    published_at: art.published_at || new Date().toISOString(),
    reading_time_mins: readingTimeMins,
    word_count: wordCount,
    hero_image: art.image_url || "/google-news/square-logo-512.png",
    hero_image_caption: art.image_alt || art.title,
    hero_image_credit: art.image_courtesy || "ZestFeedX",
    key_takeaways: [],
    content_markdown: "",
    why_it_matters: isHi ? (art.summary_hi || art.summary || "") : (art.summary_en || art.summary || ""),
    citations: [],
    tags: art.tags ? (typeof art.tags === "string" ? art.tags.split(",").map((t: string) => t.trim()) : art.tags) : [art.category],
    is_lead_story: false,
    is_secondary_story: false,
    is_trending: true,
  };
}

export interface BreakingItem {
  headline: string;
  headline_hi?: string;
  slug: string;
  source: string;
}

export function getHomePageData(lang: "en" | "hi") {
  const isHindi = lang === "hi";
  const hasDevanagari = (t?: string) => /[\u0900-\u097F]/.test(t || "");

  const filteredSeeds = (SEED_ARTICLES || []).filter((art) => {
    const isArtHindi = art.language === "hi" || hasDevanagari(art.title);
    return isHindi ? isArtHindi : !isArtHindi;
  });

  const convertedSeeds = filteredSeeds.map(seedToSlimArticle);
  const slimOriginals: OriginalArticle[] = ORIGINAL_ARTICLES.filter((a) =>
    isHindi ? Boolean(a.title_hi) : true
  ).map((a) => ({
    ...a,
    title: isHindi ? (a.title_hi || a.title) : a.title,
    deck: isHindi ? (a.deck_hi || a.deck) : a.deck,
    content_markdown: "",
    key_takeaways: [],
    citations: [],
  }));

  const sorted = [...convertedSeeds, ...slimOriginals].sort((a, b) => {
    const dateA = a.published_at ? new Date(a.published_at).getTime() : 0;
    const dateB = b.published_at ? new Date(b.published_at).getTime() : 0;
    return dateB - dateA;
  });

  // Ensure every category on the homepage gets at least a few stories within the slim payload
  const topSlice = sorted.slice(0, 48);

  const curatedReads: CuratedBrief[] =
    filteredSeeds.length >= 8
      ? filteredSeeds.slice(3, 8).map((s) => ({
          id: `brief-${s.id}`,
          title: isHindi ? (s.title_hi || s.title) : (s.title_en || s.title),
          title_hi: s.title_hi || s.title,
          summary: isHindi ? (s.summary_hi || s.summary || "") : (s.summary_en || s.summary || ""),
          source_name: s.source_name || "ZestFeedX Desk",
          source_url: `/article/${s.slug}`,
          published_at: s.published_at || new Date().toISOString(),
          category: (s.category || "india") as any,
          language: lang,
        }))
      : CURATED_BRIEFS;

  const breakingItems: BreakingItem[] =
    filteredSeeds.length > 0
      ? filteredSeeds.slice(0, 5).map((art) => ({
          headline: isHindi ? (art.title_hi || art.title) : (art.title_en || art.title),
          headline_hi: art.title_hi || art.title,
          slug: art.slug,
          source: art.source_name || "Bureau Wire",
        }))
      : [
          {
            headline: isHindi ? BREAKING_DISPATCH.headline_hi : BREAKING_DISPATCH.headline,
            headline_hi: BREAKING_DISPATCH.headline_hi,
            slug: BREAKING_DISPATCH.slug,
            source: BREAKING_DISPATCH.source_note,
          },
        ];

  return {
    initialArticles: topSlice,
    curatedReads,
    curatedBriefs: CURATED_BRIEFS,
    breakingItems,
  };
}
