import { NextRequest, NextResponse } from "next/server";

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function isAdminAuthorized(req: NextRequest): boolean {
  const expectedPass = process.env.ADMIN_PASSWORD;
  const expectedUser = process.env.ADMIN_USERNAME;
  const expectedToken = process.env.ADMIN_API_TOKEN;

  // Deny by default if credentials are not configured in environment variables
  if ((!expectedUser || !expectedPass) && !expectedToken) {
    return false;
  }

  const authHeader = req.headers.get("authorization") || "";

  if (expectedToken && authHeader.startsWith("Bearer ")) {
    const token = authHeader.slice(7).trim();
    if (token && safeEqual(token, expectedToken)) {
      return true;
    }
  }

  if (expectedUser && expectedPass && authHeader.startsWith("Basic ")) {
    try {
      const b64 = authHeader.slice(6).trim();
      const decoded = atob(b64);
      const colonIdx = decoded.indexOf(":");
      if (colonIdx !== -1) {
        const user = decoded.slice(0, colonIdx);
        const pass = decoded.slice(colonIdx + 1);
        if (safeEqual(user, expectedUser) && safeEqual(pass, expectedPass)) {
          return true;
        }
      }
    } catch {
      return false;
    }
  }

  return false;
}

export function unauthorizedAdminResponse(): NextResponse {
  return NextResponse.json(
    { error: "Unauthorized" },
    {
      status: 401,
      headers: {
        "WWW-Authenticate": 'Basic realm="ZestFeedX Admin", charset="UTF-8"',
        "Cache-Control": "no-store",
      },
    }
  );
}
