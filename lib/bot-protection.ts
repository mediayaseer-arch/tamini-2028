const BOT_UA_PATTERN =
  /(curl\/|wget\/|python-requests|python-urllib|httpx|aiohttp|scrapy|go-http-client|java\/|okhttp|axios\/|node-fetch|undici|headlesschrome|phantomjs|selenium|webdriver|playwright|puppeteer|nmap|sqlmap|nikto|dirbuster|gobuster|masscan|zgrab|censys|shodan|ahrefsbot|semrushbot|dotbot|mj12bot|bytespider|petalbot|gptbot|ccbot|claudebot|anthropic-ai|google-extended|facebookexternalhit|barkrowler|blexbot|megaindex|serpstatbot|dataforseobot)/i;

const RATE_STORE_MAX_KEYS = 2000;
const rateLimitStore = new Map<string, { count: number; resetAt: number }>();

export function isSuspiciousBotUserAgent(userAgent: string | null): boolean {
  if (!userAgent || !userAgent.trim()) return true;
  return BOT_UA_PATTERN.test(userAgent);
}

export function getClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  const cfIp = headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp;
  return "unknown";
}

export function checkRateLimit(
  bucketKey: string,
  limit: number,
  windowMs: number,
): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
  const now = Date.now();

  if (rateLimitStore.size > RATE_STORE_MAX_KEYS) {
    rateLimitStore.forEach((entry, key) => {
      if (entry.resetAt <= now) {
        rateLimitStore.delete(key);
      }
    });
    // If still oversized, evict oldest entries
    if (rateLimitStore.size > RATE_STORE_MAX_KEYS) {
      const overflow = rateLimitStore.size - Math.floor(RATE_STORE_MAX_KEYS / 2);
      const keys = Array.from(rateLimitStore.keys());
      for (let i = 0; i < overflow && i < keys.length; i++) {
        rateLimitStore.delete(keys[i]);
      }
    }
  }

  const current = rateLimitStore.get(bucketKey);
  if (!current || current.resetAt <= now) {
    rateLimitStore.set(bucketKey, { count: 1, resetAt: now + windowMs });
    return {
      allowed: true,
      remaining: Math.max(0, limit - 1),
      retryAfterSeconds: Math.ceil(windowMs / 1000),
    };
  }

  current.count += 1;
  const allowed = current.count <= limit;
  return {
    allowed,
    remaining: Math.max(0, limit - current.count),
    retryAfterSeconds: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
  };
}

export function isAllowedSameOrigin(headers: Headers): boolean {
  const secFetchSite = headers.get("sec-fetch-site");
  if (secFetchSite && secFetchSite.toLowerCase() === "cross-site") {
    return false;
  }

  const origin = headers.get("origin");
  if (!origin) return true;

  const expectedHosts = new Set<string>();
  const host = headers.get("host")?.toLowerCase();
  const forwardedHost = headers.get("x-forwarded-host")?.toLowerCase();
  if (host) expectedHosts.add(host);
  if (forwardedHost) {
    for (const part of forwardedHost.split(",")) {
      const trimmed = part.trim();
      if (trimmed) expectedHosts.add(trimmed);
    }
  }

  if (expectedHosts.size === 0) return true;

  try {
    const originHost = new URL(origin).host.toLowerCase();
    return expectedHosts.has(originHost);
  } catch {
    return false;
  }
}

export function containsHoneypotData(payload: unknown): boolean {
  if (!payload || typeof payload !== "object") return false;
  const record = payload as Record<string, unknown>;
  const trapFields = ["website_url", "_hp", "hp_field", "bot_trap"];
  for (const field of trapFields) {
    const val = record[field];
    if (typeof val === "string" && val.trim().length > 0) {
      return true;
    }
  }
  return false;
}
