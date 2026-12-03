import { NextRequest, NextResponse } from "next/server";

export const CSRF_COOKIE_NAME = "XSRF-TOKEN";
export const CSRF_HEADER_NAME = "x-xsrf-token";

export function isValidCsrfToken(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length >= 16 &&
    value.length <= 200 &&
    /^[A-Za-z0-9._-]+$/.test(value)
  );
}

function timingSafeEqualStrings(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i++) {
    mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return mismatch === 0;
}

export function generateCsrfToken(): string {
  return crypto.randomUUID();
}

export function isHttpsRequest(request: NextRequest): boolean {
  const forwardedProto = request.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim()
    .toLowerCase();
  if (forwardedProto) {
    return forwardedProto === "https";
  }
  return request.nextUrl.protocol === "https:";
}

export function setCsrfCookieOnResponse(
  request: NextRequest,
  response: NextResponse,
  token: string,
): void {
  const isHttps = isHttpsRequest(request);
  response.cookies.set(CSRF_COOKIE_NAME, token, {
    path: "/",
    httpOnly: false,
    secure: isHttps,
    sameSite: isHttps ? "none" : "lax",
    partitioned: isHttps,
    maxAge: 60 * 60 * 24,
  });
}

export function verifyCsrfRequest(request: NextRequest): {
  valid: boolean;
  token: string | null;
} {
  const cookieToken = request.cookies.get(CSRF_COOKIE_NAME)?.value?.trim();
  const headerToken = request.headers.get(CSRF_HEADER_NAME)?.trim();

  if (
    isValidCsrfToken(cookieToken) &&
    isValidCsrfToken(headerToken) &&
    timingSafeEqualStrings(cookieToken, headerToken)
  ) {
    return { valid: true, token: cookieToken };
  }

  return {
    valid: false,
    token: isValidCsrfToken(cookieToken) ? cookieToken : null,
  };
}

export function withCsrfResponse(
  request: NextRequest,
  response: NextResponse,
  tokenOverride?: string | null,
): NextResponse {
  const existingCookie = request.cookies.get(CSRF_COOKIE_NAME)?.value?.trim();
  const activeToken =
    (isValidCsrfToken(tokenOverride) ? tokenOverride : null) ||
    (isValidCsrfToken(existingCookie) ? existingCookie : null) ||
    generateCsrfToken();

  response.headers.set("X-XSRF-TOKEN", activeToken);

  const existingExpose = response.headers.get("Access-Control-Expose-Headers");
  if (!existingExpose) {
    response.headers.set("Access-Control-Expose-Headers", "X-XSRF-TOKEN");
  } else if (!existingExpose.toLowerCase().includes("x-xsrf-token")) {
    response.headers.set(
      "Access-Control-Expose-Headers",
      `${existingExpose}, X-XSRF-TOKEN`,
    );
  }

  if (!isValidCsrfToken(existingCookie) || existingCookie !== activeToken) {
    setCsrfCookieOnResponse(request, response, activeToken);
  }

  return response;
}

export function csrfErrorResponse(
  request: NextRequest,
  message = "Invalid or missing CSRF token",
): NextResponse {
  const response = NextResponse.json(
    { ok: false, error: message },
    { status: 403 },
  );
  return withCsrfResponse(request, response);
}
