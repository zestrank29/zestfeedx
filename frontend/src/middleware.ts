import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthorized, unauthorizedAdminResponse } from "@/lib/adminAuth";
import { REMOVED_ARTICLE_SLUGS } from "@/data/removedArticleSlugs";

const LINK_HEADER =
  '</llms.txt>; rel="alternate"; type="text/plain"; title="LLMs Context", </api/markdown?path=/>; rel="alternate"; type="text/markdown"; title="Markdown Version", </.well-known/mcp/server-card.json>; rel="service-desc"; type="application/json"';

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const accept = req.headers.get("accept") || "";

  // Return HTTP 410 Gone for removed copied/external-wire article URLs
  if (pathname.startsWith("/article/")) {
    const slug = pathname.slice("/article/".length).replace(/\/+$/, "");
    if (slug && REMOVED_ARTICLE_SLUGS.has(slug)) {
      return new NextResponse("410 Gone — Article removed", {
        status: 410,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "X-Robots-Tag": "noindex",
        },
      });
    }
  }

  // Enforce authentication on all /admin and /api/admin routes (all HTTP methods)
  if (
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname === "/api/admin" ||
    pathname.startsWith("/api/admin/")
  ) {
    if (!isAdminAuthorized(req)) {
      return unauthorizedAdminResponse();
    }
  }

  // Serve Markdown when an agent explicitly asks for Accept: text/markdown
  if (
    accept.includes("text/markdown") &&
    !pathname.startsWith("/api/") &&
    !pathname.startsWith("/_next/") &&
    !pathname.startsWith("/.well-known/")
  ) {
    const mdUrl = req.nextUrl.clone();
    mdUrl.pathname = "/api/markdown";
    mdUrl.searchParams.set("path", pathname);
    return NextResponse.rewrite(mdUrl);
  }

  const requestHeaders = new Headers(req.headers);
  requestHeaders.set("x-zest-lang", pathname === "/hi" || pathname === "/hi/" ? "hi" : "en");

  const res = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
  if (pathname === "/" || pathname === "/hi" || pathname === "/hi/") {
    res.headers.set("Link", LINK_HEADER);
    res.headers.set("Vary", "Accept");
  }
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|images/|google-news/).*)"],
};
