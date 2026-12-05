import { NextRequest, NextResponse } from "next/server";
import { SEED_ARTICLES } from "@/data/seedArticles";
import { ORIGINAL_ARTICLES } from "@/data/demoContent";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const id = body?.id ?? null;
    const method = body?.method || "";
    const params = body?.params || {};

    if (method === "initialize") {
      return NextResponse.json({
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: "2025-03-26",
          serverInfo: { name: "zestfeedx-news-mcp", version: "1.0.0" },
          capabilities: { tools: {} },
        },
      });
    }

    if (method === "tools/list") {
      return NextResponse.json({
        jsonrpc: "2.0",
        id,
        result: {
          tools: [
            {
              name: "search_news",
              description: "Search latest verified English and Hindi news articles on ZestFeedX.",
              inputSchema: {
                type: "object",
                properties: {
                  query: { type: "string" },
                  category: { type: "string" },
                  lang: { type: "string", enum: ["en", "hi", "all"] },
                },
              },
            },
            {
              name: "get_live_cricket",
              description: "Fetch real-time cricket match scores.",
              inputSchema: { type: "object", properties: {} },
            },
          ],
        },
      });
    }

    if (method === "tools/call") {
      const toolName = params?.name;
      const args = params?.arguments || {};

      if (toolName === "search_news") {
        const q = String(args.query || "").toLowerCase();
        const cat = String(args.category || "").toLowerCase();
        const lang = String(args.lang || "all").toLowerCase();
        const combined = [...SEED_ARTICLES, ...ORIGINAL_ARTICLES.map((a) => ({
          title: a.title,
          slug: a.slug,
          category: a.category,
          language: a.language || "en",
          published_at: a.published_at,
          summary: a.deck,
        }))];

        const matches = combined
          .filter((a: any) => {
            if (lang !== "all" && a.language !== lang) return false;
            if (cat && (a.category || "").toLowerCase() !== cat) return false;
            if (q && !`${a.title} ${a.summary}`.toLowerCase().includes(q)) return false;
            return true;
          })
          .slice(0, 10)
          .map((a: any) => ({
            title: a.title,
            url: `https://zestfeedx.com/article/${a.slug}/`,
            category: a.category,
            language: a.language,
            published_at: a.published_at,
            summary: a.summary,
          }));

        return NextResponse.json({
          jsonrpc: "2.0",
          id,
          result: {
            content: [{ type: "text", text: JSON.stringify(matches, null, 2) }],
          },
        });
      }

      if (toolName === "get_live_cricket") {
        const res = await fetch("https://static.cricinfo.com/rss/livescores.xml");
        const xml = await res.text();
        const items = Array.from(xml.matchAll(/<item>[\s\S]*?<title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/gi))
          .slice(0, 10)
          .map((m) => m[1].trim());
        return NextResponse.json({
          jsonrpc: "2.0",
          id,
          result: {
            content: [{ type: "text", text: JSON.stringify(items, null, 2) }],
          },
        });
      }
    }

    return NextResponse.json(
      { jsonrpc: "2.0", id, error: { code: -32601, message: "Method not found" } },
      { status: 400 }
    );
  } catch (error: any) {
    return NextResponse.json(
      { jsonrpc: "2.0", id: null, error: { code: -32603, message: error.message || "Internal error" } },
      { status: 500 }
    );
  }
}
