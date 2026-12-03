import type { ChatMessage, InsuranceApplication } from "./database-types";
import { safeJsonStringify } from "./supabase-client";
import { csrfFetch } from "./csrf";

async function request<T>(body: Record<string, any>, method = "POST"): Promise<T> {
  const response = await csrfFetch("/api/data", {
    method,
    headers: { "Content-Type": "application/json" },
    body: safeJsonStringify(body),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || "Database request failed");
  return result;
}

export const createApplication = async (
  data: Omit<InsuranceApplication, "id" | "createdAt" | "updatedAt">,
) => {
  const id = crypto.randomUUID();
  await request({
    operation: "upsert",
    collection: "visitor_records",
    id,
    data: {
      ...data,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  });
  return id;
};

export const updateApplication = async (
  id: string,
  data: Partial<InsuranceApplication>,
) =>
  request({
    operation: "upsert",
    collection: "visitor_records",
    id,
    data: { ...data, updatedAt: new Date().toISOString() },
  });

export const getApplication = async (id: string) => {
  const result = await request<{ data: InsuranceApplication | null }>({
    operation: "get",
    collection: "visitor_records",
    id,
  });
  return result.data ? ({ id, ...result.data } as InsuranceApplication) : null;
};

export const getAllApplications = async () => {
  throw new Error("Use the server-side applications query for admin lists.");
};

export const getApplicationsByStatus = async (_status: InsuranceApplication["status"]) => {
  throw new Error("Use the server-side applications query for admin lists.");
};

export const subscribeToApplications = (
  callback: (applications: InsuranceApplication[]) => void,
  onError?: (error: Error) => void,
) => {
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let lastRawPayload: string | null = null;

  const scheduleNext = () => {
    if (stopped) return;
    if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
    timer = setTimeout(poll, 3000);
  };

  const poll = async () => {
    if (stopped) return;
    if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
    try {
      const response = await csrfFetch("/api/applications", { cache: "no-store" });
      if (!response.ok) throw new Error("Unable to load applications");
      const rawText = await response.text();
      if (!stopped && rawText !== lastRawPayload) {
        lastRawPayload = rawText;
        const result = JSON.parse(rawText);
        callback(result.data || []);
      }
    } catch (error) {
      if (!stopped) onError?.(error instanceof Error ? error : new Error("Unable to load applications"));
    }
    scheduleNext();
  };

  const onVisibilityChange = () => {
    if (stopped) return;
    if (document.visibilityState === "visible") {
      if (timer) clearTimeout(timer);
      void poll();
    } else if (timer) {
      clearTimeout(timer);
      timer = undefined;
    }
  };

  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", onVisibilityChange);
  }

  void poll();
  return () => {
    stopped = true;
    if (timer) clearTimeout(timer);
    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", onVisibilityChange);
    }
  };
};

export const sendMessage = async (data: Omit<ChatMessage, "id" | "timestamp">) => {
  const msgId = crypto.randomUUID();
  return request({
    operation: "insert",
    collection: "chat_messages",
    id: msgId,
    data: {
      id: msgId,
      application_id: data.applicationId,
      sender_id: data.senderId,
      sender_name: data.senderName,
      sender_role: data.senderRole,
      message: data.message,
      read: data.read ?? false,
      timestamp: new Date().toISOString(),
    },
  });
};

export const getMessages = async (applicationId: string) => {
  const response = await csrfFetch(`/api/messages?applicationId=${encodeURIComponent(applicationId)}`, {
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Unable to load messages");
  const result = await response.json();
  return (result.data || []) as ChatMessage[];
};

export const subscribeToMessages = (applicationId: string, callback: (messages: ChatMessage[]) => void) => {
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let lastRawPayload: string | null = null;

  const scheduleNext = () => {
    if (stopped) return;
    if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
    timer = setTimeout(poll, 3000);
  };

  const poll = async () => {
    if (stopped) return;
    if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
    try {
      const messages = await getMessages(applicationId);
      const rawText = JSON.stringify(messages);
      if (!stopped && rawText !== lastRawPayload) {
        lastRawPayload = rawText;
        callback(messages);
      }
    } catch (error) {
      console.error("[Supabase] Message subscription error:", error);
    }
    scheduleNext();
  };

  const onVisibilityChange = () => {
    if (stopped) return;
    if (document.visibilityState === "visible") {
      if (timer) clearTimeout(timer);
      void poll();
    } else if (timer) {
      clearTimeout(timer);
      timer = undefined;
    }
  };

  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", onVisibilityChange);
  }

  void poll();
  return () => {
    stopped = true;
    if (timer) clearTimeout(timer);
    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", onVisibilityChange);
    }
  };
};

export const markMessageAsRead = async (messageId: string) =>
  request({
    operation: "upsert",
    collection: "chat_messages",
    id: messageId,
    data: { read: true },
  });

export const deleteApplication = async (id: string) =>
  request({ collection: "visitor_records", id }, "DELETE");

export const deleteMultipleApplications = async (ids: string[]) =>
  Promise.all(ids.map(deleteApplication));