import { db, schema, isDatabaseConfigured } from "@/db";
import { eq, desc, and, or, ilike } from "drizzle-orm";
import { ORIGINAL_ARTICLES, OriginalArticle, DEMO_AUTHORS } from "@/data/demoContent";
import { SEED_ARTICLES } from "@/data/seedArticles";

function seedToArticle(s: any): OriginalArticle {
  const isHindi = s.language === "hi" || /[\u0900-\u097F]/.test(s.title || "");
  const contentMd = isHindi ? (s.content_hi || s.content || "") : (s.content_en || s.content || "");
  const computedWordCount = contentMd.trim() ? contentMd.trim().split(/\s+/).length : 0;
  const computedReadMins = Math.max(1, Math.round(computedWordCount / 200));
  const authorName = (s.author_name && s.author_name !== "Pankhudi Sharma") ? s.author_name : "ZestFeedX Desk";

  return {
    id: `seed-${s.id}`,
    slug: s.slug,
    language: isHindi ? "hi" : "en",
    title: isHindi ? (s.title_hi || s.title) : (s.title_en || s.title),
    title_hi: s.title_hi || undefined,
    deck: isHindi ? (s.summary_hi || s.summary) : (s.summary_en || s.summary),
    category: (s.category || "india") as any,
    author: {
      id: "zestfeedx-desk",
      name: authorName,
      slug: "zestfeedx-desk",
      role: isHindi ? "संपादकीय डेस्क" : "Editorial Desk",
      bio: s.author_bio || (isHindi ? "ZestFeedX संपादकीय डेस्क।" : "ZestFeedX Editorial Desk."),
      avatar: "/google-news/square-logo-512.png",
      email: "news@zestfeedx.com",
    },
    published_at: s.published_at || new Date().toISOString(),
    reading_time_mins: computedReadMins,
    word_count: computedWordCount,
    hero_image: s.image_url || "/google-news/wide-logo-light.png",
    hero_image_caption: isHindi ? (s.title_hi || s.title) : (s.title_en || s.title),
    hero_image_credit: s.source_name || "ZestFeedX",
    key_takeaways: [],
    content_markdown: contentMd,
    why_it_matters: isHindi ? (s.summary_hi || s.summary) : (s.summary_en || s.summary),
    citations: s.source_url
      ? [
          {
            label: s.source_name || "Primary Source",
            url: s.source_url,
            publisher: s.source_name || "External Source",
          },
        ]
      : [],
    is_lead_story: false,
    is_secondary_story: false,
    tags: [s.category || "national"],
    topic: s.topic,
    medical_reviewed: s.medical_reviewed,
    medical_reviewer_name: s.medical_reviewer_name,
    medical_reviewer_credentials: s.medical_reviewer_credentials,
    updated_at: s.updated_at,
    why_it_matters_today: s.why_it_matters_today,
    who_is_affected: s.who_is_affected,
    what_readers_are_searching_for: s.what_readers_are_searching_for,
    primary_source: s.primary_source,
    image_license: s.image_license,
    image_photographer: s.image_photographer,
    event_date: s.event_date,
    event_date_formatted: s.event_date_formatted,
    event_type: s.event_type,
    event_region: s.event_region,
    is_preview: s.is_preview,
    is_live_cricket: s.is_live_cricket,
    match_id: s.match_id,
    live_score: s.live_score,
    match_status: s.match_status,
    score_verified_at: s.score_verified_at,
    detected_at: s.detected_at,
    verified_at: s.verified_at,
    approved_at: s.approved_at,
  };
}

export async function getLeadStory(): Promise<OriginalArticle> {
  if (isDatabaseConfigured && db) {
    try {
      const records = await db
        .select({
          article: schema.articles,
          author: schema.authors,
          category: schema.categories,
        })
        .from(schema.articles)
        .innerJoin(schema.authors, eq(schema.articles.authorId, schema.authors.id))
        .innerJoin(schema.categories, eq(schema.articles.categoryId, schema.categories.id))
        .where(
          and(
            eq(schema.articles.isLeadStory, true),
            eq(schema.articles.status, "published")
          )
        )
        .orderBy(desc(schema.articles.publishedAt))
        .limit(1);

      if (records && records.length > 0) {
        const { article: a, author: auth, category: cat } = records[0];
        return {
          id: a.id,
          slug: a.slug,
          title: a.title,
          title_hi: a.titleHi || undefined,
          deck: a.deck,
          category: cat.slug as any,
          author: {
            id: auth.id,
            name: auth.name,
            slug: auth.slug,
            role: auth.roleTitle,
            bio: auth.bio,
            avatar: auth.avatarUrl,
            twitter: auth.twitterHandle || undefined,
            email: auth.email || undefined,
          },
          published_at: a.publishedAt ? a.publishedAt.toISOString() : new Date().toISOString(),
          reading_time_mins: a.readingTimeMins,
          word_count: a.wordCount,
          hero_image: a.heroImage,
          hero_image_caption: a.heroImageCaption || "",
          hero_image_credit: a.heroImageCredit || "",
          key_takeaways: a.keyTakeaways || [],
          content_markdown: a.bodyMarkdown,
          why_it_matters: a.whyItMatters || "",
          citations: a.citations || [],
          is_lead_story: true,
          tags: [],
        };
      }
    } catch (err) {
      console.warn("DB query for lead story failed, falling back to static:", err);
    }
  }

  if (SEED_ARTICLES && SEED_ARTICLES.length > 0) {
    return seedToArticle(SEED_ARTICLES[0]);
  }
  return ORIGINAL_ARTICLES.find((a) => a.is_lead_story) || ORIGINAL_ARTICLES[0];
}

export async function getSecondaryStories(): Promise<OriginalArticle[]> {
  if (isDatabaseConfigured && db) {
    try {
      const records = await db
        .select({
          article: schema.articles,
          author: schema.authors,
          category: schema.categories,
        })
        .from(schema.articles)
        .innerJoin(schema.authors, eq(schema.articles.authorId, schema.authors.id))
        .innerJoin(schema.categories, eq(schema.articles.categoryId, schema.categories.id))
        .where(
          and(
            eq(schema.articles.isSecondaryStory, true),
            eq(schema.articles.status, "published")
          )
        )
        .orderBy(desc(schema.articles.publishedAt))
        .limit(2);

      if (records && records.length > 0) {
        return records.map(({ article: a, author: auth, category: cat }) => ({
          id: a.id,
          slug: a.slug,
          title: a.title,
          title_hi: a.titleHi || undefined,
          deck: a.deck,
          category: cat.slug as any,
          author: {
            id: auth.id,
            name: auth.name,
            slug: auth.slug,
            role: auth.roleTitle,
            bio: auth.bio,
            avatar: auth.avatarUrl,
            twitter: auth.twitterHandle || undefined,
            email: auth.email || undefined,
          },
          published_at: a.publishedAt ? a.publishedAt.toISOString() : new Date().toISOString(),
          reading_time_mins: a.readingTimeMins,
          word_count: a.wordCount,
          hero_image: a.heroImage,
          hero_image_caption: a.heroImageCaption || "",
          hero_image_credit: a.heroImageCredit || "",
          key_takeaways: a.keyTakeaways || [],
          content_markdown: a.bodyMarkdown,
          why_it_matters: a.whyItMatters || "",
          citations: a.citations || [],
          is_secondary_story: true,
          tags: [],
        }));
      }
    } catch (err) {
      console.warn("DB query for secondary stories failed, falling back to static:", err);
    }
  }

  if (SEED_ARTICLES && SEED_ARTICLES.length > 2) {
    return SEED_ARTICLES.slice(1, 3).map(seedToArticle);
  }
  return ORIGINAL_ARTICLES.filter((a) => a.is_secondary_story);
}

export async function getArticleBySlug(slug: string): Promise<OriginalArticle | null> {
  if (isDatabaseConfigured && db) {
    try {
      const records = await db
        .select({
          article: schema.articles,
          author: schema.authors,
          category: schema.categories,
        })
        .from(schema.articles)
        .innerJoin(schema.authors, eq(schema.articles.authorId, schema.authors.id))
        .innerJoin(schema.categories, eq(schema.articles.categoryId, schema.categories.id))
        .where(
          and(
            eq(schema.articles.slug, slug),
            eq(schema.articles.status, "published")
          )
        )
        .limit(1);

      if (records && records.length > 0) {
        const { article: a, author: auth, category: cat } = records[0];
        return {
          id: a.id,
          slug: a.slug,
          title: a.title,
          title_hi: a.titleHi || undefined,
          deck: a.deck,
          category: cat.slug as any,
          author: {
            id: auth.id,
            name: auth.name,
            slug: auth.slug,
            role: auth.roleTitle,
            bio: auth.bio,
            avatar: auth.avatarUrl,
            twitter: auth.twitterHandle || undefined,
            email: auth.email || undefined,
          },
          published_at: a.publishedAt ? a.publishedAt.toISOString() : new Date().toISOString(),
          reading_time_mins: a.readingTimeMins,
          word_count: a.wordCount,
          hero_image: a.heroImage,
          hero_image_caption: a.heroImageCaption || "",
          hero_image_credit: a.heroImageCredit || "",
          key_takeaways: a.keyTakeaways || [],
          content_markdown: a.bodyMarkdown,
          why_it_matters: a.whyItMatters || "",
          citations: a.citations || [],
          is_lead_story: a.isLeadStory,
          is_secondary_story: a.isSecondaryStory,
          tags: [],
        };
      }
    } catch (err) {
      console.warn("DB query for article by slug failed, falling back to static:", err);
    }
  }

  const foundSeed = SEED_ARTICLES.find((s) => s.slug === slug);
  if (foundSeed) return seedToArticle(foundSeed);

  const foundOriginal = ORIGINAL_ARTICLES.find((a) => a.slug === slug);
  if (foundOriginal) return foundOriginal;

  return null;
}

export async function getAllPublishedArticles(): Promise<OriginalArticle[]> {
  if (isDatabaseConfigured && db) {
    try {
      const records = await db
        .select({
          article: schema.articles,
          author: schema.authors,
          category: schema.categories,
        })
        .from(schema.articles)
        .innerJoin(schema.authors, eq(schema.articles.authorId, schema.authors.id))
        .innerJoin(schema.categories, eq(schema.articles.categoryId, schema.categories.id))
        .where(eq(schema.articles.status, "published"))
        .orderBy(desc(schema.articles.publishedAt));

      if (records && records.length > 0) {
        return records.map(({ article: a, author: auth, category: cat }) => ({
          id: a.id,
          slug: a.slug,
          title: a.title,
          title_hi: a.titleHi || undefined,
          deck: a.deck,
          category: cat.slug as any,
          author: {
            id: auth.id,
            name: auth.name,
            slug: auth.slug,
            role: auth.roleTitle,
            bio: auth.bio,
            avatar: auth.avatarUrl,
            twitter: auth.twitterHandle || undefined,
            email: auth.email || undefined,
          },
          published_at: a.publishedAt ? a.publishedAt.toISOString() : new Date().toISOString(),
          reading_time_mins: a.readingTimeMins,
          word_count: a.wordCount,
          hero_image: a.heroImage,
          hero_image_caption: a.heroImageCaption || "",
          hero_image_credit: a.heroImageCredit || "",
          key_takeaways: a.keyTakeaways || [],
          content_markdown: a.bodyMarkdown,
          why_it_matters: a.whyItMatters || "",
          citations: a.citations || [],
          is_lead_story: a.isLeadStory,
          is_secondary_story: a.isSecondaryStory,
          tags: [],
        }));
      }
    } catch (err) {
      console.warn("DB query for all articles failed, falling back to static:", err);
    }
  }

  return [...SEED_ARTICLES.map(seedToArticle), ...ORIGINAL_ARTICLES];
}
