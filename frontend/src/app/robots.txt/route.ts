import { NextResponse } from "next/server";

export const dynamic = "force-static";

export async function GET() {
  const body = `User-Agent: *
Allow: /
Disallow: /api/
Disallow: /admin/
Disallow: /_next/
Content-Signal: search=yes, ai-train=no

User-Agent: GPTBot
Allow: /
Disallow: /api/
Content-Signal: search=yes, ai-train=no

Host: https://zestfeedx.com
Sitemap: https://zestfeedx.com/sitemap.xml
Sitemap: https://zestfeedx.com/news-sitemap.xml
`;

  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
