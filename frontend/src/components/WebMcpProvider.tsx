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
          const res = await fetch("/api/mcp/", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              jsonrpc: "2.0",
              id: 1,
              method: "tools/call",
              params: {
                name: "search_news",
                arguments: {
                  query: args.query ? String(args.query) : "",
                  category: args.category ? String(args.category) : undefined,
                  lang: args.lang ? String(args.lang) : "all",
                },
              },
            }),
          });
          return res.json();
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
