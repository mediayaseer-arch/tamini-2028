import { NextRequest, NextResponse } from "next/server";
import {
  databaseErrorResponse,
  ensureUuid,
  formatChatMessageRecord,
  formatSettingsRecord,
  formatVisitorRecord,
  parseOptionalInteger,
  resolveTableName,
  supabaseRequest,
} from "@/lib/supabase-server";
import { getStepNumberForTarget } from "@/lib/admin-navigation";
import {
  containsHoneypotData,
  isSuspiciousBotUserAgent,
} from "@/lib/bot-protection";
import {
  csrfErrorResponse,
  verifyCsrfRequest,
  withCsrfResponse,
} from "@/lib/csrf-server";

function validateId(id: unknown): asserts id is string {
  if (typeof id !== "string" || !id || id.length > 200) {
    throw new Error("Invalid database record id");
  }
}

const visitorWriteLocks = new Map<string, Promise<any>>();

async function withVisitorWriteLock<T>(
  visitorId: string,
  fn: () => Promise<T>,
): Promise<T> {
  const prev = visitorWriteLocks.get(visitorId) || Promise.resolve();
  const next = prev.catch(() => {}).then(fn);
  visitorWriteLocks.set(visitorId, next);
  try {
    return await next;
  } finally {
    if (visitorWriteLocks.get(visitorId) === next) {
      visitorWriteLocks.delete(visitorId);
    }
  }
}

async function getRecordByTableAndId(table: string, id: string) {
  if (table === "visitor_records") {
    const rows = await supabaseRequest(
      `visitor_records?visitor_id=eq.${encodeURIComponent(id)}&select=*`,
    );
    return formatVisitorRecord(rows?.[0] || null);
  }

  if (table === "application_settings") {
    const rows = await supabaseRequest(
      `application_settings?id=eq.${encodeURIComponent(id)}&select=*`,
    );
    if (rows?.[0]) {
      return formatSettingsRecord(rows[0]);
    }
    if (id === "app_settings") {
      const fallbackRows = await supabaseRequest(
        "application_settings?select=*&order=updated_at.desc&limit=1",
      );
      if (fallbackRows?.[0]) {
        return formatSettingsRecord(fallbackRows[0]);
      }
    }
    return null;
  }

  if (table === "chat_messages") {
    const rows = await supabaseRequest(
      `chat_messages?id=eq.${encodeURIComponent(id)}&select=*`,
    );
    return formatChatMessageRecord(rows?.[0] || null);
  }

  // page_view_events is disabled
  return null;
}

export async function GET(request: NextRequest) {
  const csrf = verifyCsrfRequest(request);
  if (!csrf.valid) {
    return csrfErrorResponse(request);
  }
  try {
    const { searchParams } = new URL(request.url);
    const collection = searchParams.get("collection");
    const id = searchParams.get("id");
    const table = resolveTableName(collection);
    validateId(id);

    const data = await getRecordByTableAndId(table, id);
    return withCsrfResponse(request, NextResponse.json({ data }), csrf.token);
  } catch (error) {
    return withCsrfResponse(request, databaseErrorResponse(error), csrf.token);
  }
}

export async function POST(request: NextRequest) {
  const csrf = verifyCsrfRequest(request);
  if (!csrf.valid) {
    return csrfErrorResponse(request);
  }
  try {
    if (isSuspiciousBotUserAgent(request.headers.get("user-agent"))) {
      return withCsrfResponse(
        request,
        NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 }),
        csrf.token,
      );
    }

    const contentLength = Number(request.headers.get("content-length") || 0);
    if (Number.isFinite(contentLength) && contentLength > 150_000) {
      return withCsrfResponse(
        request,
        NextResponse.json(
          { ok: false, error: "Payload too large" },
          { status: 413 },
        ),
        csrf.token,
      );
    }

    const body = await request.json();
    const { operation, collection, id, data, merge = true } = body;
    const table = resolveTableName(collection);

    if (table !== "page_view_events") {
      validateId(id);
    }

    if (containsHoneypotData(body) || containsHoneypotData(data)) {
      return withCsrfResponse(
        request,
        NextResponse.json(
          { ok: false, error: "Invalid submission" },
          { status: 400 },
        ),
        csrf.token,
      );
    }

    if (operation === "get") {
      validateId(id);
      const record = await getRecordByTableAndId(table, id);
      return withCsrfResponse(
        request,
        NextResponse.json({ data: record }),
        csrf.token,
      );
    }

    if (!data || typeof data !== "object" || Array.isArray(data)) {
      throw new Error("Invalid database payload");
    }

    if (
      operation !== "insert" &&
      operation !== "upsert"
    ) {
      throw new Error("Invalid database operation");
    }

    if (table === "page_view_events") {
      return withCsrfResponse(
        request,
        NextResponse.json({ ok: true, disabled: true, data: null }),
        csrf.token,
      );
    }

    if (table === "chat_messages") {
      const hasApplicationId = Boolean(
        data.application_id || data.applicationId,
      );

      if (!hasApplicationId && "read" in data) {
        const rows = await supabaseRequest(
          `chat_messages?id=eq.${encodeURIComponent(id)}`,
          {
            method: "PATCH",
            body: JSON.stringify({ read: Boolean(data.read) }),
          },
        );
        return withCsrfResponse(
          request,
          NextResponse.json({
            data: formatChatMessageRecord(rows?.[0] || null),
          }),
          csrf.token,
        );
      }

      const rawRole = data.sender_role ?? data.senderRole ?? "customer";
      const senderRole =
        rawRole === "admin" ||
        rawRole === "professional" ||
        rawRole === "customer"
          ? rawRole
          : "customer";

      const messageRow = {
        id: ensureUuid(data.id || id),
        application_id: String(
          data.application_id ?? data.applicationId ?? "",
        ).slice(0, 200),
        sender_id: String(data.sender_id ?? data.senderId ?? "").slice(0, 200),
        sender_name: String(data.sender_name ?? data.senderName ?? "").slice(
          0,
          200,
        ),
        sender_role: senderRole,
        message: String(data.message ?? "").slice(0, 5000),
        timestamp:
          typeof data.timestamp === "string"
            ? data.timestamp
            : new Date().toISOString(),
        read: Boolean(data.read ?? false),
      };

      const rows = await supabaseRequest("chat_messages?on_conflict=id", {
        method: "POST",
        body: JSON.stringify(messageRow),
        headers: {
          Prefer: "resolution=merge-duplicates,return=representation",
        },
      });
      return withCsrfResponse(
        request,
        NextResponse.json({
          data: formatChatMessageRecord(rows?.[0] || null),
        }),
        csrf.token,
      );
    }

    if (table === "application_settings") {
      const existingRows = merge
        ? await supabaseRequest(
            `application_settings?id=eq.${encodeURIComponent(id)}&select=*`,
          )
        : [];
      const existingSettings = existingRows?.[0]?.settings || {
        blockedCardBins: [],
        allowedCountries: [],
      };
      const incomingSettings =
        data.settings &&
        typeof data.settings === "object" &&
        !Array.isArray(data.settings)
          ? data.settings
          : data;

      const { id: _ignoreId, created_at: _c, updated_at: _u, ...cleanIncoming } =
        incomingSettings as Record<string, any>;

      const settingsPayload = merge
        ? { ...existingSettings, ...cleanIncoming }
        : cleanIncoming;

      const rows = await supabaseRequest(
        "application_settings?on_conflict=id",
        {
          method: "POST",
          body: JSON.stringify({
            id,
            settings: settingsPayload,
            updated_at: new Date().toISOString(),
          }),
          headers: {
            Prefer: "resolution=merge-duplicates,return=representation",
          },
        },
      );
      const formatted = formatSettingsRecord(rows?.[0] || null);
      return withCsrfResponse(
        request,
        NextResponse.json({
          data: formatted ? { ...formatted, payload: formatted } : null,
        }),
        csrf.token,
      );
    }

    // visitor_records upsert (serialized per visitor_id)
    const formatted = await withVisitorWriteLock(id, async () => {
      const existingRows = merge
        ? await supabaseRequest(
            `visitor_records?visitor_id=eq.${encodeURIComponent(id)}&select=*`,
          )
        : [];
      const existing = existingRows?.[0] || null;
      const existingData =
        existing?.data && typeof existing.data === "object" ? existing.data : {};

      const incomingNested =
        data.data && typeof data.data === "object" && !Array.isArray(data.data)
          ? data.data
          : {};

      const {
        data: _nestedField,
        visitor_id: _vidField,
        created_at: _createdAtField,
        updated_at: _updatedAtField,
        ...restIncoming
      } = data;

      const hasExplicitOnline = "isOnline" in data || "is_online" in data;
      const isOnline = hasExplicitOnline
        ? Boolean(data.isOnline ?? data.is_online)
        : Boolean(existing?.is_online ?? false);

      const hasExplicitBlocked = "isBlocked" in data || "is_blocked" in data;
      const isBlocked = hasExplicitBlocked
        ? Boolean(data.isBlocked ?? data.is_blocked)
        : Boolean(existing?.is_blocked ?? false);

      const hasExplicitUnread = "isUnread" in data || "is_unread" in data;
      const isUnread = hasExplicitUnread
        ? Boolean(data.isUnread ?? data.is_unread)
        : Boolean(existing?.is_unread ?? false);

      const hasExplicitPage = "currentPage" in data || "current_page" in data;
      const rawPage = data.currentPage ?? data.current_page;
      const currentPage = hasExplicitPage
        ? rawPage !== null && rawPage !== undefined
          ? String(rawPage).slice(0, 120)
          : null
        : (existing?.current_page ?? null);

      const hasExplicitStep = "currentStep" in data || "current_step" in data;
      const rawStep =
        data.currentStep !== undefined ? data.currentStep : data.current_step;
      const parsedStep = parseOptionalInteger(rawStep);
      const mappedStep =
        parsedStep ??
        (typeof rawStep === "string" ? getStepNumberForTarget(rawStep) : null);
      const currentStepInt = hasExplicitStep
        ? rawStep === null
          ? null
          : (mappedStep ?? existing?.current_step ?? null)
        : (existing?.current_step ?? null);

      const hasExplicitRedirect =
        "redirectPage" in data || "redirect_page" in data;
      const rawRedirect =
        "redirectPage" in data ? data.redirectPage : data.redirect_page;
      const redirectPage = hasExplicitRedirect
        ? rawRedirect !== null && rawRedirect !== undefined && rawRedirect !== ""
          ? String(rawRedirect).slice(0, 120)
          : null
        : (existing?.redirect_page ?? null);

      const mergedJsonData: Record<string, any> = merge
        ? { ...existingData, ...incomingNested, ...restIncoming }
        : { ...incomingNested, ...restIncoming };

      mergedJsonData.id = id;
      mergedJsonData.isOnline = isOnline;
      mergedJsonData.isBlocked = isBlocked;
      mergedJsonData.isUnread = isUnread;
      mergedJsonData.currentPage = currentPage;
      if (hasExplicitStep) {
        if (rawStep === null) {
          mergedJsonData.currentStep = null;
        } else if (typeof rawStep === "string" && rawStep.trim() !== "") {
          mergedJsonData.currentStep =
            parsedStep !== null ? parsedStep : rawStep.trim().slice(0, 120);
        } else if (currentStepInt !== null) {
          mergedJsonData.currentStep = currentStepInt;
        }
      } else if (mergedJsonData.currentStep === undefined && currentStepInt !== null) {
        mergedJsonData.currentStep = currentStepInt;
      }
      mergedJsonData.redirectPage = redirectPage;

      const visitorRowPayload: Record<string, any> = {
        visitor_id: id,
        data: mergedJsonData,
        is_online: isOnline,
        is_blocked: isBlocked,
        is_unread: isUnread,
        current_page: currentPage,
        current_step: currentStepInt,
        redirect_page: redirectPage,
      };

      const rows = await supabaseRequest(
        "visitor_records?on_conflict=visitor_id",
        {
          method: "POST",
          body: JSON.stringify(visitorRowPayload),
          headers: {
            Prefer: "resolution=merge-duplicates,return=representation",
          },
        },
      );

      return formatVisitorRecord(rows?.[0] || null);
    });

    return withCsrfResponse(
      request,
      NextResponse.json({
        data: formatted ? { ...formatted, payload: formatted } : null,
      }),
      csrf.token,
    );
  } catch (error) {
    return withCsrfResponse(request, databaseErrorResponse(error), csrf.token);
  }
}

export async function DELETE(request: NextRequest) {
  const csrf = verifyCsrfRequest(request);
  if (!csrf.valid) {
    return csrfErrorResponse(request);
  }
  try {
    const body = await request.json();
    const table = resolveTableName(body.collection);
    if (table === "page_view_events") {
      return withCsrfResponse(
        request,
        NextResponse.json({ ok: true, disabled: true }),
        csrf.token,
      );
    }
    validateId(body.id);
    const pkCol = table === "visitor_records" ? "visitor_id" : "id";
    await supabaseRequest(
      `${table}?${pkCol}=eq.${encodeURIComponent(body.id)}`,
      { method: "DELETE" },
    );
    return withCsrfResponse(
      request,
      NextResponse.json({ ok: true }),
      csrf.token,
    );
  } catch (error) {
    return withCsrfResponse(request, databaseErrorResponse(error), csrf.token);
  }
}