import { NextRequest, NextResponse } from "next/server";
import {
  checkRateLimit,
  getClientIp,
  isAllowedSameOrigin,
  isSuspiciousBotUserAgent,
} from "./lib/bot-protection";

const STATIC_EXT_REGEX =
  /\.(?:ico|png|jpg|jpeg|webp|svg|gif|woff2?|ttf|eot|css|js|map|json|txt|xml)$/i;

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/assets/") ||
    pathname.startsWith("/companies/") ||
    STATIC_EXT_REGEX.test(pathname)
  ) {
    return NextResponse.next();
  }

  const userAgent = request.headers.get("user-agent");
  const isApiRoute = pathname.startsWith("/api/");
  const ip = getClientIp(request.headers);

  // Block known automated scrapers, headless browsers, and security scanners
  if (isSuspiciousBotUserAgent(userAgent)) {
    return NextResponse.json(
      { ok: false, error: "Automated requests are not permitted" },
      { status: 403, headers: { "X-Robots-Tag": "noindex, nofollow" } },
    );
  }

  // Enforce same-origin checks on mutating API calls
  if (
    isApiRoute &&
    ["POST", "PUT", "PATCH", "DELETE"].includes(request.method.toUpperCase())
  ) {
    if (!isAllowedSameOrigin(request.headers)) {
      return NextResponse.json(
        { ok: false, error: "Forbidden cross-origin request" },
        { status: 403 },
      );
    }
  }

  // Per-IP sliding-window rate limits
  let limit = 240;
  let bucket = `page:${ip}`;

  if (pathname.startsWith("/api/vehicles/")) {
    limit = 20;
    bucket = `vehicles:${ip}`;
  } else if (pathname === "/api/data") {
    limit = 150;
    bucket = `data:${ip}`;
  } else if (isApiRoute) {
    limit = 100;
    bucket = `api:${ip}`;
  }

  const rateResult = checkRateLimit(bucket, limit, 60_000);
  if (!rateResult.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many requests. Please slow down." },
      {
        status: 429,
        headers: {
          "Retry-After": String(rateResult.retryAfterSeconds),
          "X-RateLimit-Limit": String(limit),
          "X-RateLimit-Remaining": "0",
        },
      },
    );
  }

  const response = NextResponse.next();
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-RateLimit-Remaining", String(rateResult.remaining));
  if (isApiRoute) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
