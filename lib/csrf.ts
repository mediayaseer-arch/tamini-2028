/**
 * Client-side CSRF protection helper for API requests and responses
 */

export const CSRF_COOKIE_NAME = "XSRF-TOKEN";
export const CSRF_HEADER_NAME = "X-XSRF-TOKEN";

let cachedCsrfToken: string | null = null;

function isValidToken(token: string | null | undefined): token is string {
  return (
    typeof token === "string" &&
    token.length >= 16 &&
    token.length <= 200 &&
    /^[A-Za-z0-9._-]+$/.test(token)
  );
}

function readCsrfCookie(): string | null {
  if (typeof document === "undefined") return null;
  const nameEQ = CSRF_COOKIE_NAME + "=";
  const ca = document.cookie ? document.cookie.split(";") : [];
  for (let i = 0; i < ca.length; i++) {
    let c = ca[i];
    while (c.charAt(0) === " ") c = c.substring(1, c.length);
    if (c.indexOf(nameEQ) === 0) {
      const raw = c.substring(nameEQ.length, c.length);
      try {
        const decoded = decodeURIComponent(raw).trim();
        if (isValidToken(decoded)) return decoded;
      } catch {
        const trimmed = raw.trim();
        if (isValidToken(trimmed)) return trimmed;
      }
    }
  }
  return null;
}

function writeCsrfCookie(token: string): void {
  if (typeof document === "undefined" || typeof window === "undefined") return;
  const isHttps = window.location?.protocol === "https:";
  const encoded = encodeURIComponent(token);
  if (isHttps) {
    document.cookie = `${CSRF_COOKIE_NAME}=${encoded}; path=/; max-age=86400; Secure; SameSite=None; Partitioned`;
  } else {
    document.cookie = `${CSRF_COOKIE_NAME}=${encoded}; path=/; max-age=86400; SameSite=Lax`;
  }
}

export function getCsrfToken(): string {
  if (typeof window === "undefined") return "";

  const fromCookie = readCsrfCookie();
  if (fromCookie) {
    cachedCsrfToken = fromCookie;
    return fromCookie;
  }

  if (isValidToken(cachedCsrfToken)) {
    writeCsrfCookie(cachedCsrfToken);
    return cachedCsrfToken;
  }

  const newToken =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `${Math.random().toString(36).substring(2)}${Date.now().toString(36)}-${Math.random().toString(36).substring(2)}`;

  cachedCsrfToken = newToken;
  writeCsrfCookie(newToken);
  return newToken;
}

export function getCsrfHeaders(
  extraHeaders: Record<string, string> = {},
): Record<string, string> {
  const token = getCsrfToken();
  return {
    "Content-Type": "application/json",
    [CSRF_HEADER_NAME]: token,
    ...extraHeaders,
  };
}

export function syncCsrfFromResponse(response: Response): string | null {
  if (typeof window === "undefined") return null;
  const headerToken = response.headers.get(CSRF_HEADER_NAME)?.trim();
  if (isValidToken(headerToken)) {
    cachedCsrfToken = headerToken;
    if (readCsrfCookie() !== headerToken) {
      writeCsrfCookie(headerToken);
    }
    return headerToken;
  }
  return null;
}

export async function csrfFetch(
  input: RequestInfo | URL,
  init: RequestInit = {},
): Promise<Response> {
  const headers = new Headers(init.headers);
  if (!headers.has(CSRF_HEADER_NAME)) {
    headers.set(CSRF_HEADER_NAME, getCsrfToken());
  }

  const response = await fetch(input, {
    ...init,
    headers,
    credentials: init.credentials ?? "same-origin",
  });

  const syncedToken = syncCsrfFromResponse(response);

  if (response.status === 403 && syncedToken) {
    const retryHeaders = new Headers(init.headers);
    retryHeaders.set(CSRF_HEADER_NAME, syncedToken);
    const retryResponse = await fetch(input, {
      ...init,
      headers: retryHeaders,
      credentials: init.credentials ?? "same-origin",
    });
    syncCsrfFromResponse(retryResponse);
    return retryResponse;
  }

  return response;
}
