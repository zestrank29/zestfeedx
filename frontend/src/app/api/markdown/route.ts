import { NextRequest, NextResponse } from "next/server";
import { SEED_ARTICLES } from "@/data/seedArticles";
import { ORIGINAL_ARTICLES } from "@/data/demoContent";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const reqPath = (searchParams.get("path") || "/").replace(/\/+$/, "") || "/";

  // Article Markdown
  if (reqPath.startsWith("/article/")) {
    const slug = reqPath.replace(/^\/article\//, "").replace(/\/$/, "");
    const seed = (SEED_ARTICLES || []).find((a) => a.slug === slug);
    const orig = ORIGINAL_ARTICLES.find((a) => a.slug === slug);
    const art = seed || orig;

    if (!art) {
      return new NextResponse(`# 404 Not Found\n\nArticle \`${slug}\` not found.\n`, {
        status: 404,
        headers: { "Content-Type": "text/markdown; charset=utf-8" },
      });
    }

    const title = (art as any).title || "";
    const summary = (art as any).summary || (art as any).deck || "";
    const body = (art as any).content || (art as any).content_markdown || "";
    const pub = (art as any).published_at || "";
    const cat = (art as any).category || "news";
    const srcUrl = (art as any).source_url || `https://zestfeedx.com/article/${slug}/`;

    const md = `# ${title}

- **Canonical URL:** https://zestfeedx.com/article/${slug}/
- **Category:** ${cat}
- **Published:** ${pub}
- **Source:** ${srcUrl}

> ${summary}

${body}
`;
    return new NextResponse(md, {
      status: 200,
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        Vary: "Accept",
      },
    });
  }

  // Homepage / Hindi Homepage Markdown
  const isHi = reqPath === "/hi";
  const all = [
    ...(SEED_ARTICLES || []).map((a) => ({
      title: a.title,
      slug: a.slug,
      category: a.category,
      language: a.language || "en",
      published_at: a.published_at,
      summary: a.summary,
    })),
    ...ORIGINAL_ARTICLES.map((a) => ({
      title: a.title,
      slug: a.slug,
      category: a.category,
      language: a.language || "en",
      published_at: a.published_at,
      summary: a.deck,
    })),
  ].filter((a) => (isHi ? a.language === "hi" : a.language !== "hi"));

  const topItems = all.slice(0, 20);
  const lines = topItems
    .map(
      (a, idx) =>
        `${idx + 1}. **[${a.title}](https://zestfeedx.com/article/${a.slug}/)** (${a.category}, ${a.published_at})\n   ${a.summary}`
    )
    .join("\n\n");

  const md = `# ZestFeedX — ${isHi ? "ताज़ा समाचार (Hindi Edition)" : "Latest India & World News"}

- **Canonical URL:** https://zestfeedx.com${isHi ? "/hi/" : "/"}
- **LLMs Context:** https://zestfeedx.com/llms.txt
- **News Sitemap:** https://zestfeedx.com/news-sitemap.xml
- **MCP Server Card:** https://zestfeedx.com/.well-known/mcp/server-card.json

## Top Headlines

${lines}
`;

  return new NextResponse(md, {
    status: 200,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      Vary: "Accept",
      Link: '</llms.txt>; rel="alternate"; type="text/plain", </.well-known/mcp/server-card.json>; rel="service-desc"; type="application/json"',
    },
  });
}
