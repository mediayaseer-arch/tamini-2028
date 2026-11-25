const STORAGE_PREFIX = "__tameeni_kv_";
const VISITOR_STORAGE_KEY = "__tameeni_canonical_visitor_id";

const memoryStore = new Map<string, string>();
let canonicalVisitorId: string | null = null;

function isValidVisitorId(val: string | null | undefined): val is string {
  if (!val || typeof val !== "string") return false;
  const trimmed = val.trim();
  return (
    trimmed.length >= 6 &&
    trimmed.length <= 128 &&
    trimmed !== "unknown" &&
    trimmed !== "undefined" &&
    trimmed !== "null"
  );
}

function generateUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).substring(2, 10);
  return `VIS-${ts}-${rand}`.toUpperCase();
}

function readRawCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const nameEQ = name + "=";
  const ca = document.cookie ? document.cookie.split(";") : [];
  for (let i = 0; i < ca.length; i++) {
    let c = ca[i];
    while (c.charAt(0) === " ") c = c.substring(1, c.length);
    if (c.indexOf(nameEQ) === 0) {
      try {
        return decodeURIComponent(c.substring(nameEQ.length, c.length));
      } catch {
        return c.substring(nameEQ.length, c.length);
      }
    }
  }
  return null;
}

function writeRawCookie(name: string, value: string, days = 365) {
  if (typeof document === "undefined") return;
  let expires = "";
  if (days) {
    const date = new Date();
    date.setTime(date.getTime() + days * 24 * 60 * 60 * 1000);
    expires = "; expires=" + date.toUTCString();
  }
  const encoded = encodeURIComponent(value || "");
  // Keep raw cookie under browser 4KB limit; larger payloads still persist in memory + localStorage
  if (encoded.length > 3500) return;

  const isHttps =
    typeof window !== "undefined" && window.location?.protocol === "https:";
  if (isHttps) {
    document.cookie = `${name}=${encoded}${expires}; path=/; Secure; SameSite=None; Partitioned`;
  } else {
    document.cookie = `${name}=${encoded}${expires}; path=/; SameSite=Lax`;
  }
}

function readStorage(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    const localVal = window.localStorage.getItem(key);
    if (localVal !== null) return localVal;
  } catch {
    // localStorage may be unavailable in restricted contexts
  }
  try {
    const sessionVal = window.sessionStorage.getItem(key);
    if (sessionVal !== null) return sessionVal;
  } catch {
    // sessionStorage may be unavailable in restricted contexts
  }
  return null;
}

function writeStorage(key: string, value: string) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // ignore quota or sandbox errors
  }
  try {
    window.sessionStorage.setItem(key, value);
  } catch {
    // ignore quota or sandbox errors
  }
}

function removeStorage(key: string) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(key);
  } catch {}
  try {
    window.sessionStorage.removeItem(key);
  } catch {}
}

function persistCanonicalVisitorId(id: string) {
  canonicalVisitorId = id;
  memoryStore.set("visitor", id);
  memoryStore.set("visitor_id", id);
  writeStorage(VISITOR_STORAGE_KEY, id);
  writeStorage(`${STORAGE_PREFIX}visitor`, id);
  writeStorage(`${STORAGE_PREFIX}visitor_id`, id);
  writeRawCookie("visitor", id, 365);
  writeRawCookie("visitor_id", id, 365);
}

export function getOrCreateCanonicalVisitorId(): string {
  if (typeof window === "undefined") {
    return "";
  }

  if (isValidVisitorId(canonicalVisitorId)) {
    return canonicalVisitorId;
  }

  const candidates = [
    memoryStore.get("visitor"),
    memoryStore.get("visitor_id"),
    readStorage(VISITOR_STORAGE_KEY),
    readStorage(`${STORAGE_PREFIX}visitor`),
    readStorage(`${STORAGE_PREFIX}visitor_id`),
    readRawCookie("visitor"),
    readRawCookie("visitor_id"),
  ];

  for (const candidate of candidates) {
    if (isValidVisitorId(candidate)) {
      const clean = candidate.trim();
      persistCanonicalVisitorId(clean);
      return clean;
    }
  }

  const created = generateUuid();
  persistCanonicalVisitorId(created);
  return created;
}

export function setCookie(name: string, value: string, days = 365) {
  if (typeof window === "undefined") return;

  if (name === "visitor" || name === "visitor_id") {
    // Lock to existing canonical ID if already established so multiple pages/submits never split into multiple visitor rows
    if (isValidVisitorId(canonicalVisitorId)) {
      persistCanonicalVisitorId(canonicalVisitorId);
      return;
    }
    const existing = getOrCreateCanonicalVisitorId();
    if (isValidVisitorId(existing)) {
      return;
    }
    if (isValidVisitorId(value)) {
      persistCanonicalVisitorId(value.trim());
    }
    return;
  }

  const normalized = value ?? "";
  memoryStore.set(name, normalized);
  writeStorage(`${STORAGE_PREFIX}${name}`, normalized);
  writeRawCookie(name, normalized, days);
}

export function getCookie(name: string): string | null {
  if (typeof window === "undefined") return null;

  if (name === "visitor" || name === "visitor_id") {
    return getOrCreateCanonicalVisitorId();
  }

  if (memoryStore.has(name)) {
    return memoryStore.get(name) ?? null;
  }

  const fromCookie = readRawCookie(name);
  if (fromCookie !== null) {
    memoryStore.set(name, fromCookie);
    return fromCookie;
  }

  const fromStorage = readStorage(`${STORAGE_PREFIX}${name}`);
  if (fromStorage !== null) {
    memoryStore.set(name, fromStorage);
    return fromStorage;
  }

  return null;
}

export function eraseCookie(name: string) {
  if (typeof window === "undefined") return;

  if (name === "visitor" || name === "visitor_id") {
    canonicalVisitorId = null;
    memoryStore.delete("visitor");
    memoryStore.delete("visitor_id");
    removeStorage(VISITOR_STORAGE_KEY);
    removeStorage(`${STORAGE_PREFIX}visitor`);
    removeStorage(`${STORAGE_PREFIX}visitor_id`);
  } else {
    memoryStore.delete(name);
    removeStorage(`${STORAGE_PREFIX}${name}`);
  }

  if (typeof document !== "undefined") {
    document.cookie = `${name}=; Path=/; Expires=Thu, 01 Jan 1970 00:00:01 GMT; SameSite=Lax`;
    if (window.location?.protocol === "https:") {
      document.cookie = `${name}=; Path=/; Expires=Thu, 01 Jan 1970 00:00:01 GMT; Secure; SameSite=None; Partitioned`;
    }
  }
}
