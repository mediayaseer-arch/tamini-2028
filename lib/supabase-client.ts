import { getOrCreateCanonicalVisitorId } from "./cookies";
import { csrfFetch } from "./csrf";

export type DocumentReference = { collection: string; id: string };

export type DocumentSnapshot = {
  id: string;
  exists: () => boolean;
  data: () => Record<string, any>;
};

export const db = { provider: "server-api" };
export type Firestore = typeof db;
export type DatabaseInstance = typeof db;

function normalizeCollectionName(collection: string): string {
  if (collection === "pays") return "visitor_records";
  if (collection === "settings") return "application_settings";
  if (collection === "messages") return "chat_messages";
  if (collection === "events") return "page_view_events";
  return collection;
}

function normalizeRecordId(collection: string, rawId: string): string {
  if (collection !== "visitor_records") return rawId;
  const trimmed = typeof rawId === "string" ? rawId.trim() : "";
  if (!trimmed || trimmed === "unknown" || trimmed === "undefined" || trimmed === "null") {
    return typeof window !== "undefined" ? getOrCreateCanonicalVisitorId() : trimmed;
  }
  return trimmed;
}

export function doc(
  param1: unknown,
  param2: string,
  param3?: string,
): DocumentReference {
  if (typeof param3 === "string") {
    const collection = normalizeCollectionName(param2);
    return { collection, id: normalizeRecordId(collection, param3) };
  }
  const collection = normalizeCollectionName(String(param1));
  return { collection, id: normalizeRecordId(collection, param2) };
}

function isPlainObject(value: object): boolean {
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

export function sanitizeForJson(value: any, seen = new WeakSet()): any {
  if (value === null || value === undefined) return value;
  if (typeof value !== "object") {
    if (typeof value === "function" || typeof value === "symbol") return undefined;
    if (typeof value === "bigint") return value.toString();
    return value;
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  // Duck typing for DOM node, React Fiber, SyntheticEvent, Window, Document
  if (
    typeof value.nodeType === "number" ||
    typeof value.tagName === "string" ||
    typeof value.nodeName === "string" ||
    typeof value.preventDefault === "function" ||
    typeof value.stopPropagation === "function" ||
    value.nativeEvent !== undefined ||
    value.ownerDocument !== undefined ||
    value.defaultView !== undefined ||
    value.$typeof !== undefined ||
    value._owner !== undefined ||
    value.stateNode !== undefined ||
    value.memoizedProps !== undefined ||
    value.memoizedState !== undefined ||
    (value.return !== undefined && value.child !== undefined) ||
    (value.target !== undefined && value.currentTarget !== undefined && value.type !== undefined)
  ) {
    return undefined;
  }

  // Only perform slower cross-realm tag checks for non-plain objects
  if (!Array.isArray(value) && !isPlainObject(value)) {
    try {
      const tag = Object.prototype.toString.call(value);
      if (
        tag.includes("Element") ||
        tag.includes("HTML") ||
        tag.includes("Node") ||
        tag.includes("Window") ||
        tag.includes("Document") ||
        tag.includes("Event") ||
        tag.includes("Location") ||
        tag.includes("Promise")
      ) {
        return undefined;
      }
    } catch {}
  }

  if (seen.has(value)) {
    return undefined;
  }
  seen.add(value);

  if (Array.isArray(value)) {
    const cleanArr: any[] = [];
    for (let i = 0; i < value.length; i++) {
      const item = sanitizeForJson(value[i], seen);
      if (item !== undefined) cleanArr.push(item);
    }
    return cleanArr;
  }

  const cleanObj: Record<string, any> = {};
  for (const [k, v] of Object.entries(value)) {
    if (
      k.startsWith("__react") ||
      k.startsWith("$") ||
      k.startsWith("_owner") ||
      k === "stateNode" ||
      k === "return" ||
      k === "child" ||
      k === "sibling" ||
      k === "memoizedProps" ||
      k === "memoizedState" ||
      k === "target" ||
      k === "currentTarget" ||
      k === "nativeEvent" ||
      k === "view"
    ) {
      continue;
    }
    const sanitized = sanitizeForJson(v, seen);
    if (sanitized !== undefined) {
      cleanObj[k] = sanitized;
    }
  }
  return cleanObj;
}

export function safeJsonStringify(data: any): string {
  try {
    const seen = new WeakSet();
    const cleaned = sanitizeForJson(data, seen);
    return JSON.stringify(cleaned);
  } catch (err) {
    console.warn("[supabase-client] Safe JSON fallback used:", err);
    try {
      const fallbackObj: Record<string, any> = {};
      if (typeof data === "object" && data !== null) {
        for (const k of Object.keys(data)) {
          const val = data[k];
          if (typeof val === "string" || typeof val === "number" || typeof val === "boolean") {
            fallbackObj[k] = val;
          }
        }
      }
      return JSON.stringify(fallbackObj);
    } catch {
      return "{}";
    }
  }
}

type CachedDocEntry = {
  exists: boolean;
  data: Record<string, any>;
  rawJson: string;
};

type SnapshotSubscriber = {
  onNext: (snapshot: DocumentSnapshot) => void;
  onError?: (error: Error) => void;
  lastDeliveredJson: string | null;
};

type SnapshotChannel = {
  reference: DocumentReference;
  subscribers: Set<SnapshotSubscriber>;
  timer?: ReturnType<typeof setTimeout>;
  polling: boolean;
  visibilityHandler?: () => void;
};

const docCache = new Map<string, CachedDocEntry>();
const inflightReads = new Map<string, Promise<DocumentSnapshot>>();
const writeChains = new Map<string, Promise<any>>();
const lastAddDataSignature = new Map<string, { sig: string; ts: number }>();
const snapshotChannels = new Map<string, SnapshotChannel>();

function getDocKey(reference: DocumentReference): string {
  return `${reference.collection}:${reference.id}`;
}

function makeSnapshot(id: string, entry: CachedDocEntry): DocumentSnapshot {
  return {
    id,
    exists: () => entry.exists,
    data: () => entry.data,
  };
}

export function getCachedDocumentData(reference: DocumentReference): Record<string, any> | null {
  const cached = docCache.get(getDocKey(reference));
  return cached?.exists ? cached.data : null;
}

function updateDocCache(reference: DocumentReference, exists: boolean, data: Record<string, any>): CachedDocEntry {
  const key = getDocKey(reference);
  const rawJson = exists ? JSON.stringify(data) : "null";
  const entry: CachedDocEntry = { exists, data, rawJson };
  docCache.set(key, entry);
  return entry;
}

function notifyChannelSubscribers(key: string, id: string, entry: CachedDocEntry) {
  const channel = snapshotChannels.get(key);
  if (!channel) return;
  const snapshot = makeSnapshot(id, entry);
  for (const sub of Array.from(channel.subscribers)) {
    if (sub.lastDeliveredJson !== entry.rawJson) {
      sub.lastDeliveredJson = entry.rawJson;
      try {
        sub.onNext(snapshot);
      } catch (err) {
        console.error("[onSnapshot] Subscriber callback error:", err);
      }
    }
  }
}

async function request(
  method: "GET" | "POST" | "PATCH" | "DELETE",
  body: Record<string, any>,
): Promise<any> {
  const payload = body.operation === "get" ? JSON.stringify(body) : safeJsonStringify(body);
  try {
    const response = await csrfFetch("/api/data", {
      method,
      headers: { "Content-Type": "application/json" },
      body: payload,
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      const cachedKey =
        typeof body.collection === "string" && typeof body.id === "string"
          ? `${body.collection}:${body.id}`
          : "";
      const cached = cachedKey ? docCache.get(cachedKey) : undefined;
      return {
        ok: false,
        transient: true,
        data: cached?.exists ? cached.data : body.data || null,
      };
    }
    return result;
  } catch {
    const cachedKey =
      typeof body.collection === "string" && typeof body.id === "string"
        ? `${body.collection}:${body.id}`
        : "";
    const cached = cachedKey ? docCache.get(cachedKey) : undefined;
    return {
      ok: false,
      transient: true,
      data: cached?.exists ? cached.data : body.data || null,
    };
  }
}

export async function setDoc(
  reference: DocumentReference,
  data: Record<string, any>,
  options: { merge?: boolean } = {},
) {
  const normalizedRef: DocumentReference = {
    collection: reference.collection,
    id: normalizeRecordId(reference.collection, reference.id),
  };
  if (normalizedRef.collection === "page_view_events") return null;
  if (!normalizedRef.id) return null;

  const merge = options.merge !== false;
  const key = getDocKey(normalizedRef);

  const runWrite = async () => {
    const result = await request("POST", {
      operation: "upsert",
      collection: normalizedRef.collection,
      id: normalizedRef.id,
      data,
      merge,
    });

    if (
      normalizedRef.collection !== "chat_messages" &&
      normalizedRef.collection !== "page_view_events"
    ) {
      const serverPayload = result?.data?.payload || result?.data;
      if (serverPayload && typeof serverPayload === "object") {
        const entry = updateDocCache(normalizedRef, true, {
          ...serverPayload,
          id: normalizedRef.id,
        });
        notifyChannelSubscribers(key, normalizedRef.id, entry);
      } else {
        const existing = docCache.get(key);
        const nextData = merge
          ? { ...(existing?.data || {}), ...data, id: normalizedRef.id }
          : { ...data, id: normalizedRef.id };
        const entry = updateDocCache(normalizedRef, true, nextData);
        notifyChannelSubscribers(key, normalizedRef.id, entry);
      }
    }

    return result;
  };

  if (
    normalizedRef.collection === "chat_messages" ||
    normalizedRef.collection === "page_view_events"
  ) {
    return runWrite();
  }

  const prevChain = writeChains.get(key) || Promise.resolve();
  const nextChain = prevChain.catch(() => {}).then(runWrite);
  writeChains.set(key, nextChain);
  try {
    return await nextChain;
  } finally {
    if (writeChains.get(key) === nextChain) {
      writeChains.delete(key);
    }
  }
}

export async function updateDoc(
  reference: DocumentReference,
  data: Record<string, any>,
) {
  return setDoc(reference, data, { merge: true });
}

export async function getDoc(reference: DocumentReference): Promise<DocumentSnapshot> {
  if (reference.collection === "page_view_events") {
    return makeSnapshot(reference.id, { exists: false, data: {}, rawJson: "null" });
  }
  const key = getDocKey(reference);
  const pending = inflightReads.get(key);
  if (pending) return pending;

  const readPromise = (async () => {
    try {
      const result = await request("POST", {
        operation: "get",
        collection: reference.collection,
        id: reference.id,
      });
      const exists = Boolean(result.data);
      const data = result.data || {};
      const entry = updateDocCache(reference, exists, data);
      return makeSnapshot(reference.id, entry);
    } finally {
      inflightReads.delete(key);
    }
  })();

  inflightReads.set(key, readPromise);
  return readPromise;
}

export function onSnapshot(
  reference: DocumentReference,
  onNext: (snapshot: DocumentSnapshot) => void,
  onError?: (error: Error) => void,
) {
  const key = getDocKey(reference);
  const subscriber: SnapshotSubscriber = {
    onNext,
    onError,
    lastDeliveredJson: null,
  };

  let channel = snapshotChannels.get(key);
  const isNewChannel = !channel;

  if (!channel) {
    channel = {
      reference,
      subscribers: new Set(),
      polling: false,
    };
    snapshotChannels.set(key, channel);
  }

  channel.subscribers.add(subscriber);

  // Immediately deliver cached snapshot if available
  const cached = docCache.get(key);
  if (cached) {
    queueMicrotask(() => {
      if (channel?.subscribers.has(subscriber) && subscriber.lastDeliveredJson === null) {
        subscriber.lastDeliveredJson = cached.rawJson;
        subscriber.onNext(makeSnapshot(reference.id, cached));
      }
    });
  }

  const scheduleNextPoll = (ch: SnapshotChannel) => {
    if (ch.timer) clearTimeout(ch.timer);
    if (ch.subscribers.size === 0) return;
    if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
    ch.timer = setTimeout(() => {
      void runPoll(ch);
    }, 3000);
  };

  const runPoll = async (ch: SnapshotChannel) => {
    if (ch.subscribers.size === 0 || ch.polling) return;
    if (typeof document !== "undefined" && document.visibilityState === "hidden") return;

    ch.polling = true;
    try {
      const docSnap = await getDoc(ch.reference);
      if (ch.subscribers.size > 0) {
        const entry = docCache.get(key) || {
          exists: docSnap.exists(),
          data: docSnap.data(),
          rawJson: docSnap.exists() ? JSON.stringify(docSnap.data()) : "null",
        };
        notifyChannelSubscribers(key, ch.reference.id, entry);
      }
    } catch (error: any) {
      const msg = error?.message || String(error);
      if (!msg.includes("Failed to fetch") && !msg.includes("NetworkError")) {
        const errObj = error instanceof Error ? error : new Error("Database request failed");
        for (const sub of Array.from(ch.subscribers)) {
          sub.onError?.(errObj);
        }
      } else {
        console.warn("[onSnapshot] Transient network error:", msg);
      }
    } finally {
      ch.polling = false;
      scheduleNextPoll(ch);
    }
  };

  if (isNewChannel) {
    if (typeof document !== "undefined") {
      channel.visibilityHandler = () => {
        if (!channel || channel.subscribers.size === 0) return;
        if (document.visibilityState === "visible") {
          void runPoll(channel);
        } else if (channel.timer) {
          clearTimeout(channel.timer);
          channel.timer = undefined;
        }
      };
      document.addEventListener("visibilitychange", channel.visibilityHandler);
    }
    void runPoll(channel);
  }

  return () => {
    const activeChannel = snapshotChannels.get(key);
    if (!activeChannel) return;
    activeChannel.subscribers.delete(subscriber);
    if (activeChannel.subscribers.size === 0) {
      if (activeChannel.timer) {
        clearTimeout(activeChannel.timer);
        activeChannel.timer = undefined;
      }
      if (activeChannel.visibilityHandler && typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", activeChannel.visibilityHandler);
      }
      snapshotChannels.delete(key);
    }
  };
}

export async function addData(data: Record<string, any>) {
  if (!data || typeof data !== "object") return;
  if (data.nativeEvent || typeof data.preventDefault === "function" || data.target || data.currentTarget) {
    console.warn("[addData] Received event object instead of data record. Ignoring event.");
    return;
  }
  const sanitized = sanitizeForJson(data) || {};
  const canonicalId =
    typeof window !== "undefined" ? getOrCreateCanonicalVisitorId() : "";
  const explicitId =
    typeof sanitized.id === "string" &&
    sanitized.id.trim() &&
    sanitized.id !== "unknown"
      ? sanitized.id.trim()
      : "";
  const visitorId = canonicalId || explicitId;
  if (!visitorId) return;

  sanitized.id = visitorId;
  delete sanitized.stepHistory;

  const { timestamp: _ts, insurCompletedAt: _ic, comparCompletedAt: _cc, nafadUpdatedAt: _nu, lastActiveAt: _la, ...sigFields } = sanitized;
  const payloadSig = JSON.stringify(sigFields);
  const nowMs = Date.now();
  const prevSig = lastAddDataSignature.get(visitorId);
  if (prevSig && prevSig.sig === payloadSig && nowMs - prevSig.ts < 2500) {
    return;
  }
  lastAddDataSignature.set(visitorId, { sig: payloadSig, ts: nowMs });

  const reference = doc(db, "visitor_records", visitorId);
  let previousSteps: any[] = [];
  const cachedData = getCachedDocumentData(reference);
  if (cachedData && Array.isArray(cachedData.stepHistory)) {
    previousSteps = cachedData.stepHistory;
  } else {
    const existing = await getDoc(reference);
    if (Array.isArray(existing.data().stepHistory)) {
      previousSteps = existing.data().stepHistory;
    }
  }

  const nowIso = new Date().toISOString();
  const stepSnapshot = {
    page: sanitized.currentPage || null,
    step: sanitized.currentStep || null,
    submittedAt: nowIso,
    data: sanitized,
  };

  const nextSteps = [...previousSteps];
  const lastStep = nextSteps[nextSteps.length - 1];
  if (
    lastStep &&
    lastStep.page === stepSnapshot.page &&
    lastStep.step === stepSnapshot.step
  ) {
    nextSteps[nextSteps.length - 1] = stepSnapshot;
  } else {
    nextSteps.push(stepSnapshot);
  }

  return setDoc(
    reference,
    {
      ...sanitized,
      isUnread: true,
      stepHistory: nextSteps.slice(-20),
    },
    { merge: true },
  );
}

export async function getData(id: string) {
  const snapshot = await getDoc(doc(db, "visitor_records", id));
  return snapshot.exists() ? snapshot.data() : null;
}

export function logAnalyticsEvent(
  _eventName: string,
  _params: Record<string, any> = {},
) {
  // page_view_events tracking is disabled
}