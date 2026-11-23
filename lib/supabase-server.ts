import { NextResponse } from "next/server";
import type {
  ApplicationSettingsRow,
  ChatMessageRow,
  PageViewEventRow,
  VisitorRecordRow,
} from "./database-types";

const supabaseUrl = process.env.SUPABASE_URL;
const serviceRoleKey =
  process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

export type SchemaTableName =
  | "visitor_records"
  | "application_settings"
  | "chat_messages"
  | "page_view_events";

const COLLECTION_TO_TABLE: Record<string, SchemaTableName> = {
  pays: "visitor_records",
  visitor_records: "visitor_records",
  settings: "application_settings",
  application_settings: "application_settings",
  messages: "chat_messages",
  chat_messages: "chat_messages",
  events: "page_view_events",
  page_view_events: "page_view_events",
};

export function resolveTableName(collection: unknown): SchemaTableName {
  if (typeof collection !== "string" || !(collection in COLLECTION_TO_TABLE)) {
    throw new Error("Invalid database collection");
  }
  return COLLECTION_TO_TABLE[collection];
}

export function parseOptionalInteger(value: unknown): number | null {
  if (typeof value === "number" && Number.isInteger(value)) {
    return value;
  }
  if (typeof value === "string" && /^-?\d+$/.test(value.trim())) {
    const parsed = Number.parseInt(value.trim(), 10);
    return Number.isSafeInteger(parsed) ? parsed : null;
  }
  return null;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function ensureUuid(value: unknown): string {
  if (typeof value === "string" && UUID_REGEX.test(value)) {
    return value;
  }
  return crypto.randomUUID();
}

export function formatVisitorRecord(
  row: Partial<VisitorRecordRow> | null,
): Record<string, any> | null {
  if (!row) return null;
  const jsonData: Record<string, any> =
    row.data && typeof row.data === "object" && !Array.isArray(row.data)
      ? row.data
      : {};

  const isOnline =
    typeof row.is_online === "boolean"
      ? row.is_online
      : Boolean(jsonData.isOnline ?? jsonData.is_online ?? false);
  const isBlocked =
    typeof row.is_blocked === "boolean"
      ? row.is_blocked
      : Boolean(jsonData.isBlocked ?? jsonData.is_blocked ?? false);
  const isUnread =
    typeof row.is_unread === "boolean"
      ? row.is_unread
      : Boolean(jsonData.isUnread ?? jsonData.is_unread ?? false);
  const currentPage =
    row.current_page !== undefined
      ? row.current_page
      : (jsonData.currentPage ?? jsonData.current_page ?? null);
  const currentStep =
    row.current_step !== null && row.current_step !== undefined
      ? row.current_step
      : (jsonData.currentStep ?? jsonData.current_step ?? null);
  const redirectPage =
    row.redirect_page !== undefined
      ? row.redirect_page
      : (jsonData.redirectPage ?? jsonData.redirect_page ?? null);

  return {
    ...jsonData,
    id: row.visitor_id,
    visitor_id: row.visitor_id,
    data: jsonData,
    isOnline,
    is_online: isOnline,
    isBlocked,
    is_blocked: isBlocked,
    isUnread,
    is_unread: isUnread,
    currentPage,
    current_page: currentPage,
    currentStep,
    current_step: row.current_step ?? null,
    redirectPage,
    redirect_page: redirectPage,
    createdAt: row.created_at ?? jsonData.createdAt,
    created_at: row.created_at ?? jsonData.createdAt,
    updatedAt: row.updated_at ?? jsonData.updatedAt,
    updated_at: row.updated_at ?? jsonData.updatedAt,
  };
}

export function formatSettingsRecord(
  row: Partial<ApplicationSettingsRow> | null,
): Record<string, any> | null {
  if (!row) return null;
  const settings: Record<string, any> =
    row.settings && typeof row.settings === "object" ? row.settings : {};
  return {
    id: row.id,
    blockedCardBins: Array.isArray(settings.blockedCardBins)
      ? settings.blockedCardBins
      : [],
    allowedCountries: Array.isArray(settings.allowedCountries)
      ? settings.allowedCountries
      : [],
    ...settings,
    settings,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export function formatChatMessageRecord(row: Partial<ChatMessageRow> | null) {
  if (!row) return null;
  return {
    id: row.id,
    applicationId: row.application_id || "",
    application_id: row.application_id || "",
    senderId: row.sender_id || "",
    sender_id: row.sender_id || "",
    senderName: row.sender_name || "",
    sender_name: row.sender_name || "",
    senderRole: row.sender_role || "customer",
    sender_role: row.sender_role || "customer",
    message: row.message || "",
    timestamp: row.timestamp || new Date().toISOString(),
    read: Boolean(row.read),
  };
}

// In-memory fallback database matching the exact PostgreSQL schema when Supabase credentials are not configured
let mockEventAutoId = 1;
const mockStorage = {
  visitor_records: new Map<string, VisitorRecordRow>(),
  application_settings: new Map<string, ApplicationSettingsRow>(),
  chat_messages: new Map<string, ChatMessageRow>(),
  page_view_events: new Map<number, PageViewEventRow>(),
};

export function isSupabaseConfiguredServer(): boolean {
  return Boolean(supabaseUrl && serviceRoleKey);
}

export function assertSupabaseConfig() {
  if (!supabaseUrl || !serviceRoleKey) {
    console.warn(
      "[AI Studio] Supabase not configured — using in-memory store matching schema. Set SUPABASE_URL and SUPABASE_SECRET_KEY to connect live database.",
    );
  }
}

function extractFilterValue(decodedPath: string, column: string): string | null {
  const regex = new RegExp(`[?&]${column}=eq\\.([^&]+)`);
  const match = decodedPath.match(regex);
  return match ? match[1] : null;
}

function handleMockRequest(path: string, init: RequestInit = {}): any {
  const method = (init.method || "GET").toUpperCase();
  const body = init.body ? JSON.parse(init.body as string) : null;
  const decodedPath = decodeURIComponent(path);
  const nowIso = new Date().toISOString();

  if (decodedPath.startsWith("visitor_records")) {
    const store = mockStorage.visitor_records;
    const visitorIdFilter = extractFilterValue(decodedPath, "visitor_id");

    if (method === "DELETE") {
      if (visitorIdFilter) store.delete(visitorIdFilter);
      return [];
    }

    if (method === "PATCH") {
      if (visitorIdFilter && body) {
        const existing = store.get(visitorIdFilter);
        if (existing) {
          const updated: VisitorRecordRow = {
            ...existing,
            ...body,
            data:
              body.data && typeof body.data === "object"
                ? body.data
                : existing.data,
            updated_at: nowIso,
          };
          store.set(visitorIdFilter, updated);
          return [updated];
        }
      }
      return [];
    }

    if (method === "POST" && body) {
      const vid = String(body.visitor_id || "");
      if (!vid) return [];
      const existing = store.get(vid);
      const nextRow: VisitorRecordRow = {
        visitor_id: vid,
        data:
          body.data && typeof body.data === "object"
            ? body.data
            : existing?.data || {},
        is_online:
          typeof body.is_online === "boolean"
            ? body.is_online
            : (existing?.is_online ?? false),
        is_blocked:
          typeof body.is_blocked === "boolean"
            ? body.is_blocked
            : (existing?.is_blocked ?? false),
        is_unread:
          typeof body.is_unread === "boolean"
            ? body.is_unread
            : (existing?.is_unread ?? false),
        current_page:
          body.current_page !== undefined
            ? body.current_page
            : (existing?.current_page ?? null),
        current_step:
          body.current_step !== undefined
            ? parseOptionalInteger(body.current_step)
            : (existing?.current_step ?? null),
        redirect_page:
          body.redirect_page !== undefined
            ? body.redirect_page
            : (existing?.redirect_page ?? null),
        created_at: existing?.created_at || body.created_at || nowIso,
        updated_at: nowIso,
      };
      store.set(vid, nextRow);
      return [nextRow];
    }

    if (method === "GET") {
      if (visitorIdFilter) {
        const row = store.get(visitorIdFilter);
        return row ? [row] : [];
      }
      return Array.from(store.values()).sort((a, b) =>
        b.updated_at.localeCompare(a.updated_at),
      );
    }
  }

  if (decodedPath.startsWith("application_settings")) {
    const store = mockStorage.application_settings;
    const idFilter = extractFilterValue(decodedPath, "id");

    if (method === "DELETE") {
      if (idFilter) store.delete(idFilter);
      return [];
    }

    if (method === "POST" && body?.id) {
      const existing = store.get(body.id);
      const nextRow: ApplicationSettingsRow = {
        id: body.id,
        settings:
          body.settings && typeof body.settings === "object"
            ? body.settings
            : existing?.settings || {
                blockedCardBins: [],
                allowedCountries: [],
              },
        created_at: existing?.created_at || nowIso,
        updated_at: nowIso,
      };
      store.set(body.id, nextRow);
      return [nextRow];
    }

    if (method === "GET") {
      if (idFilter) {
        const row = store.get(idFilter);
        return row ? [row] : [];
      }
      return Array.from(store.values());
    }
  }

  if (decodedPath.startsWith("chat_messages")) {
    const store = mockStorage.chat_messages;
    const idFilter = extractFilterValue(decodedPath, "id");
    const appIdFilter = extractFilterValue(decodedPath, "application_id");

    if (method === "DELETE") {
      if (idFilter) store.delete(idFilter);
      return [];
    }

    if (method === "PATCH") {
      if (idFilter && body) {
        const existing = store.get(idFilter);
        if (existing) {
          const updated: ChatMessageRow = { ...existing, ...body };
          store.set(idFilter, updated);
          return [updated];
        }
      }
      return [];
    }

    if (method === "POST" && body) {
      const msgId = ensureUuid(body.id);
      const existing = store.get(msgId);
      const role =
        body.sender_role === "admin" ||
        body.sender_role === "professional" ||
        body.sender_role === "customer"
          ? body.sender_role
          : existing?.sender_role || "customer";

      const newMsg: ChatMessageRow = {
        id: msgId,
        application_id: String(
          body.application_id ?? existing?.application_id ?? "",
        ),
        sender_id: String(body.sender_id ?? existing?.sender_id ?? ""),
        sender_name: String(body.sender_name ?? existing?.sender_name ?? ""),
        sender_role: role,
        message: String(body.message ?? existing?.message ?? ""),
        timestamp: body.timestamp || existing?.timestamp || nowIso,
        read:
          typeof body.read === "boolean"
            ? body.read
            : (existing?.read ?? false),
      };
      store.set(msgId, newMsg);
      return [newMsg];
    }

    if (method === "GET") {
      if (idFilter) {
        const row = store.get(idFilter);
        return row ? [row] : [];
      }
      if (appIdFilter) {
        return Array.from(store.values())
          .filter((m) => m.application_id === appIdFilter)
          .sort((a, b) => a.timestamp.localeCompare(b.timestamp));
      }
      return Array.from(store.values());
    }
  }

  if (decodedPath.startsWith("page_view_events")) {
    const store = mockStorage.page_view_events;
    const visitorIdFilter = extractFilterValue(decodedPath, "visitor_id");

    if (method === "POST" && body) {
      const id = mockEventAutoId++;
      const eventRow: PageViewEventRow = {
        id,
        page: body.page ?? null,
        visitor_id: body.visitor_id ?? null,
        event_name: body.event_name || "page_view",
        metadata:
          body.metadata && typeof body.metadata === "object"
            ? body.metadata
            : {},
        created_at: nowIso,
      };
      store.set(id, eventRow);
      return [eventRow];
    }

    if (method === "GET") {
      const all = Array.from(store.values());
      const filtered = visitorIdFilter
        ? all.filter((e) => e.visitor_id === visitorIdFilter)
        : all;
      return filtered.sort((a, b) =>
        (b.created_at || "").localeCompare(a.created_at || ""),
      );
    }
  }

  return [];
}

export async function supabaseRequest(path: string, init: RequestInit = {}) {
  if (!supabaseUrl || !serviceRoleKey) {
    assertSupabaseConfig();
    return handleMockRequest(path, init);
  }

  try {
    const response = await fetch(`${supabaseUrl}/rest/v1/${path}`, {
      ...init,
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
        "Content-Type": "application/json",
        Prefer: "return=representation",
        ...(init.headers || {}),
      },
      cache: "no-store",
    });

    if (!response.ok) {
      const detail = await response.text();
      if (
        response.status === 401 ||
        detail.includes("JWT") ||
        detail.includes("PGRST303")
      ) {
        console.warn(
          "[Supabase] 401 or JWT issue. Falling back to in-memory store:",
          detail,
        );
        return handleMockRequest(path, init);
      }
      throw new Error(`Supabase request failed (${response.status}): ${detail}`);
    }

    return response.status === 204 ? null : response.json();
  } catch (error: any) {
    const msg = error?.message || String(error);
    if (
      msg.includes("JWT") ||
      msg.includes("PGRST303") ||
      msg.includes("401") ||
      msg.includes("fetch failed")
    ) {
      console.warn("[Supabase] Request error falling back to mock store:", msg);
      return handleMockRequest(path, init);
    }
    throw error;
  }
}

export function databaseErrorResponse(error: unknown) {
  console.error("[Supabase]", error);
  return NextResponse.json(
    {
      ok: false,
      error: error instanceof Error ? error.message : "Database request failed",
    },
    { status: 500 },
  );
}