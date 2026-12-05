"use client";

import { useEffect } from "react";

export default function WebMcpProvider() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    const nav = window.navigator as Navigator & {
      modelContext?: {
        registerTool?: (tool: {
          name: string;
          description: string;
          inputSchema: Record<string, unknown>;
          execute: (args: Record<string, unknown>) => Promise<unknown>;
        }) => void;
      };
    };

    if (!nav?.modelContext || typeof nav.modelContext.registerTool !== "function") {
      return;
    }

    try {
      nav.modelContext.registerTool({
        name: "search_zestfeedx_news",
        description: "Search latest verified English and Hindi news articles on ZestFeedX by keyword, category, or language.",
        inputSchema: {
          type: "object",
          properties: {
            query: { type: "string", description: "Search keyword or topic" },
            category: { type: "string", description: "Optional category (health, cricket, markets, tech, india, world, sports, entertainment)" },
            lang: { type: "string", enum: ["en", "hi", "all"], description: "Language filter" },
          },
        },
        execute: async (args) => {
          const params = new URLSearchParams();
          if (args.query) params.set("search", String(args.query));
          if (args.category) params.set("category", String(args.category));
          if (args.lang) params.set("lang", String(args.lang));
          const res = await fetch(`/api/admin/articles?${params.toString()}`);
          const data = await res.json();
          return {
            articles: (data.articles || []).slice(0, 10).map((a: any) => ({
              title: a.title,
              url: `https://zestfeedx.com/article/${a.slug}/`,
              category: a.category,
              language: a.language,
              published_at: a.published_at,
              summary: a.summary,
            })),
          };
        },
      });

      nav.modelContext.registerTool({
        name: "get_live_cricket_scores",
        description: "Fetch real-time live cricket match scores and status from ZestFeedX.",
        inputSchema: {
          type: "object",
          properties: {},
        },
        execute: async () => {
          const res = await fetch("/api/cricket/live");
          return res.json();
        },
      });

      nav.modelContext.registerTool({
        name: "get_live_india_markets",
        description: "Fetch live Sensex, Nifty 50, Gold, Silver, and USD/INR quotes from ZestFeedX.",
        inputSchema: {
          type: "object",
          properties: {},
        },
        execute: async () => {
          const res = await fetch("/api/markets/live");
          return res.json();
        },
      });
    } catch {
      // Ignore if browser modelContext rejects duplicate registrations
    }
  }, []);

  return null;
}
