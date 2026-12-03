import { NextRequest, NextResponse } from "next/server";
import {
  checkRateLimit,
  getClientIp,
  isAllowedSameOrigin,
  isSuspiciousBotUserAgent,
} from "./lib/bot-protection";
import {
  csrfErrorResponse,
  verifyCsrfRequest,
  withCsrfResponse,
} from "./lib/csrf-server";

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
  const method = request.method.toUpperCase();
  const ip = getClientIp(request.headers);

  // Block known automated scrapers, headless browsers, and security scanners
  if (isSuspiciousBotUserAgent(userAgent)) {
    return NextResponse.json(
      { ok: false, error: "Automated requests are not permitted" },
      { status: 403, headers: { "X-Robots-Tag": "noindex, nofollow" } },
    );
  }

  let csrfTokenForResponse: string | null = null;

  // Enforce same-origin and CSRF checks on all API requests (except CORS preflight OPTIONS)
  if (isApiRoute && method !== "OPTIONS") {
    if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
      if (!isAllowedSameOrigin(request.headers)) {
        return csrfErrorResponse(request, "Forbidden cross-origin request");
      }
    }

    const csrfResult = verifyCsrfRequest(request);
    if (!csrfResult.valid) {
      return csrfErrorResponse(request);
    }
    csrfTokenForResponse = csrfResult.token;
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
    const rateResponse = NextResponse.json(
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
    return withCsrfResponse(request, rateResponse, csrfTokenForResponse);
  }

  const response = NextResponse.next();
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-RateLimit-Remaining", String(rateResult.remaining));
  if (isApiRoute) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  }
  return withCsrfResponse(request, response, csrfTokenForResponse);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
