import { NextResponse } from "next/server";

export const dynamic = "force-static";

export async function GET() {
  const card = {
    $schema: "https://modelcontextprotocol.io/schemas/server-card/sep-1649.json",
    name: "zestfeedx-news-mcp",
    displayName: "ZestFeedX News & Live Data MCP Server",
    version: "1.0.0",
    description:
      "Access verified English and Hindi news dispatches, live cricket scores, and Indian market telemetry from ZestFeedX.",
    homepage: "https://zestfeedx.com/",
    endpoint: "https://zestfeedx.com/api/mcp",
    transport: "streamable-http",
    authentication: {
      required: false,
      type: "none",
    },
    capabilities: {
      tools: [
        {
          name: "search_news",
          description: "Search latest verified English and Hindi news articles on ZestFeedX.",
        },
        {
          name: "get_live_cricket",
          description: "Get real-time live cricket scores and match status.",
        },
        {
          name: "get_live_markets",
          description: "Get live Sensex, Nifty 50, Gold, Silver, and USD/INR rates.",
        },
      ],
      resources: [
        {
          uri: "https://zestfeedx.com/llms.txt",
          name: "LLMs Context Index",
          mimeType: "text/plain",
        },
        {
          uri: "https://zestfeedx.com/api/markdown?path=/",
          name: "Homepage Markdown",
          mimeType: "text/markdown",
        },
      ],
    },
  };

  return NextResponse.json(card, {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
      "Access-Control-Allow-Origin": "*",
    },
  });
}
