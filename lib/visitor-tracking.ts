import { db, doc, setDoc, getDoc, getCachedDocumentData, safeJsonStringify, sanitizeForJson } from "./supabase-client";
import { getCookie, setCookie, getOrCreateCanonicalVisitorId } from "@/lib/cookies";
import { csrfFetch } from "@/lib/csrf";


let _listenersInitialized = false;
let _activityInterval: ReturnType<typeof setInterval> | null = null;
let _activityHandlers: Array<{ event: string; handler: () => void }> = [];
let _writeQueue: Array<{ visitorId: string; data: Record<string, any> }> = [];
let _flushTimeout: ReturnType<typeof setTimeout> | null = null;
let _cachedCountry: string | null = null;
let _countryPromise: Promise<string> | null = null;
const _initializedVisitors = new Set<string>();
const _initPromises = new Map<string, Promise<any>>();

export function generateVisitorRef(): string {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 8);
  return `REF-${timestamp}-${random}`.toUpperCase();
}

export function getOrCreateVisitorID(): string {
  return getOrCreateCanonicalVisitorId();
}

export function getDeviceType(): string {
  if (typeof window === "undefined") return "unknown";

  const ua = navigator.userAgent;

  if (/(tablet|ipad|playbook|silk)|(android(?!.*mobi))/i.test(ua)) {
    return "tablet";
  }
  if (
    /Mobile|Android|iP(hone|od)|IEMobile|BlackBerry|Kindle|Silk-Accelerated|(hpw|web)OS|Opera M(obi|ini)/.test(
      ua,
    )
  ) {
    return "mobile";
  }
  return "desktop";
}

export function getBrowser(): string {
  if (typeof window === "undefined") return "unknown";

  const ua = navigator.userAgent;

  if (ua.includes("Firefox")) return "Firefox";
  if (ua.includes("SamsungBrowser")) return "Samsung Browser";
  if (ua.includes("Opera") || ua.includes("OPR")) return "Opera";
  if (ua.includes("Trident")) return "Internet Explorer";
  if (ua.includes("Edge")) return "Edge";
  if (ua.includes("Chrome")) return "Chrome";
  if (ua.includes("Safari")) return "Safari";

  return "unknown";
}

export function getOS(): string {
  if (typeof window === "undefined") return "unknown";

  const ua = navigator.userAgent;

  if (ua.includes("Win")) return "Windows";
  if (ua.includes("Mac")) return "MacOS";
  if (ua.includes("Linux")) return "Linux";
  if (ua.includes("Android")) return "Android";
  if (ua.includes("iOS") || ua.includes("iPhone") || ua.includes("iPad"))
    return "iOS";

  return "unknown";
}

export function getScreenResolution(): string {
  if (typeof window === "undefined") return "unknown";

  return `${window.screen.width}x${window.screen.height}`;
}

export async function getCountry(): Promise<string> {
  if (_cachedCountry) return _cachedCountry;

  if (typeof document !== "undefined") {
    const cookieCountry = getCookie("visitor_country");
    if (cookieCountry) {
      _cachedCountry = cookieCountry;
      return cookieCountry;
    }
  }

  if (_countryPromise) return _countryPromise;

  _countryPromise = (async () => {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2500);

      const response = await csrfFetch("/api/geo", { signal: controller.signal });
      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }
      const geo = await response.json();
      const country =
        (typeof geo?.countryName === "string" && geo.countryName.trim()) ||
        (typeof geo?.countryCode === "string" && geo.countryCode.trim()) ||
        "Saudi Arabia";
      _cachedCountry = country;
      if (typeof document !== "undefined" && country !== "unknown") {
        setCookie("visitor_country", country);
        if (typeof geo?.countryCode === "string" && geo.countryCode.trim()) {
          setCookie("country", geo.countryCode.trim());
        }
      }
      return country;
    } catch (error) {
      console.error("Error fetching country:", error);
      return "Saudi Arabia";
    } finally {
      _countryPromise = null;
    }
  })();

  return _countryPromise;
}

function backupToLocalStorage(visitorId: string, data: Record<string, any>) {
  if (typeof document === "undefined") return;
  try {
    const key = `__fb_backup_${visitorId}`;
    const existing = JSON.parse(getCookie(key) || "{}");
    const sanitizedData = sanitizeForJson(data) || {};
    const merged = { ...existing, ...sanitizedData };
    setCookie(key, safeJsonStringify(merged));
  } catch {}
}

async function safeWrite(visitorId: string, data: Record<string, any>) {
  if (!visitorId || !db) return;
  try {
    const docRef = doc("pays", visitorId);
    await setDoc(docRef, data, { merge: true });
  } catch (error) {
    console.error("[OnlineTracking] Error writing, backing up locally:", error);
    backupToLocalStorage(visitorId, data);
  }
}

function batchedWrite(visitorId: string, data: Record<string, any>) {
  const existing = _writeQueue.find((q) => q.visitorId === visitorId);
  if (existing) {
    existing.data = { ...existing.data, ...data };
  } else {
    _writeQueue.push({ visitorId, data });
  }

  if (_flushTimeout) clearTimeout(_flushTimeout);
  _flushTimeout = setTimeout(flushWriteQueue, 2000);
}

async function flushWriteQueue() {
  const items = [..._writeQueue];
  _writeQueue = [];
  _flushTimeout = null;

  for (const item of items) {
    await safeWrite(item.visitorId, item.data);
  }
}

export async function initializeVisitorTracking(visitorId: string) {
  if (!visitorId) return null;

  if (_initializedVisitors.has(visitorId)) {
    setupOnlineOfflineListeners(visitorId);
    setupActivityTracker(visitorId);
    return getCachedDocumentData(doc("pays", visitorId));
  }

  const inflightInit = _initPromises.get(visitorId);
  if (inflightInit) return inflightInit;

  const initPromise = (async () => {
    try {
      if (db) {
        try {
          const docRef = doc("pays", visitorId);
          const cached = getCachedDocumentData(docRef);
          if (cached) {
            _initializedVisitors.add(visitorId);
            setupOnlineOfflineListeners(visitorId);
            setupActivityTracker(visitorId);
            return cached;
          }

          const docSnap = await getDoc(docRef);
          if (docSnap.exists()) {
            await setDoc(
              docRef,
              {
                isOnline: true,
                lastActiveAt: new Date().toISOString(),
              },
              { merge: true },
            );
            _initializedVisitors.add(visitorId);
            setupOnlineOfflineListeners(visitorId);
            setupActivityTracker(visitorId);
            return docSnap.data();
          }
        } catch (error) {
          console.error("[OnlineTracking] Error checking existing visitor:", error);
        }
      }

      const country = await getCountry();

      const trackingData = {
        id: visitorId,
        referenceNumber: visitorId,
        country: country,
        deviceType: getDeviceType(),
        browser: getBrowser(),
        os: getOS(),
        screenResolution: getScreenResolution(),
        isOnline: true,
        isBlocked: false,
        isUnread: true,
        currentStep: 1,
        currentPage: "home",
        createdAt: new Date().toISOString(),
        lastActiveAt: new Date().toISOString(),
        sessionStartAt: new Date().toISOString(),
      };

      await setDoc(doc("pays", visitorId), trackingData, { merge: true });
      _initializedVisitors.add(visitorId);

      setupOnlineOfflineListeners(visitorId);
      setupActivityTracker(visitorId);

      return trackingData;
    } finally {
      _initPromises.delete(visitorId);
    }
  })();

  _initPromises.set(visitorId, initPromise);
  return initPromise;
}

function setupOnlineOfflineListeners(visitorId: string) {
  if (typeof window === "undefined") return;
  if (!db) return;
  if (_listenersInitialized) return;
  _listenersInitialized = true;

  const onOnline = () => {
    safeWrite(visitorId, {
      isOnline: true,
      lastActiveAt: new Date().toISOString(),
    });
  };
  const onOffline = () =>
    safeWrite(visitorId, {
      isOnline: false,
      lastActiveAt: new Date().toISOString(),
    });
  const onVisChange = () => {
    if (document.visibilityState === "visible") {
      safeWrite(visitorId, {
        isOnline: true,
        lastActiveAt: new Date().toISOString(),
      });
    } else {
      flushWriteQueue();
      safeWrite(visitorId, {
        isOnline: false,
        lastActiveAt: new Date().toISOString(),
      });
    }
  };
  const onUnload = () => {
    flushWriteQueue();
    if (db) {
      try {
        const payload = safeJsonStringify({
          visitorId,
          isOnline: false,
          lastActiveAt: new Date().toISOString(),
        });
        void csrfFetch("/api/beacon", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: payload,
          keepalive: true,
        }).catch(() => {});
      } catch {}
    }
    safeWrite(visitorId, {
      isOnline: false,
      lastActiveAt: new Date().toISOString(),
    });
  };

  window.addEventListener("online", onOnline);
  window.addEventListener("offline", onOffline);
  document.addEventListener("visibilitychange", onVisChange);
  window.addEventListener("beforeunload", onUnload);
}

function setupActivityTracker(visitorId: string) {
  if (typeof window === "undefined") return;
  if (!db) return;

  if (_activityInterval) {
    clearInterval(_activityInterval);
  }
  _activityHandlers.forEach(({ event, handler }) => {
    document.removeEventListener(event, handler);
  });
  _activityHandlers = [];

  const updateActivity = () => {
    if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
    batchedWrite(visitorId, {
      lastActiveAt: new Date().toISOString(),
      isOnline: true,
    });
  };

  _activityInterval = setInterval(updateActivity, 15000);

  const events = ["mousedown", "keydown", "scroll", "touchstart"];
  let lastActivityUpdate = Date.now();

  const handleActivity = () => {
    const now = Date.now();
    if (now - lastActivityUpdate > 10000) {
      lastActivityUpdate = now;
      updateActivity();
    }
  };

  events.forEach((event) => {
    document.addEventListener(event, handleActivity, { passive: true });
    _activityHandlers.push({ event, handler: handleActivity });
  });
}

export async function updateVisitorPage(
  visitorId: string,
  page: string,
  step?: number | null,
) {
  if (!visitorId || !db) return;

  const payload: Record<string, any> = {
    currentPage: page,
    lastActiveAt: new Date().toISOString(),
    isOnline: true,
    [`${page}VisitedAt`]: new Date().toISOString(),
  };

  if (typeof step === "number" && Number.isFinite(step)) {
    payload.currentStep = step;
  }

  try {
    const docRef = doc("pays", visitorId);
    await setDoc(docRef, payload, { merge: true });
  } catch (error) {
    console.error("[OnlineTracking] Error updating visitor page:", error);
    backupToLocalStorage(visitorId, {
      currentPage: page,
      ...(typeof step === "number" ? { currentStep: step } : {}),
    });
  }
}

export async function saveFormData(
  visitorId: string,
  data: any,
  pageName: string,
) {
  if (!visitorId || !db) return;

  const timestampedData = {
    ...data,
    lastActiveAt: new Date().toISOString(),
    isOnline: true,
  };

  backupToLocalStorage(visitorId, timestampedData);

  try {
    const docRef = doc("pays", visitorId);
    const cached = getCachedDocumentData(docRef);
    const existingHistory = cached && Array.isArray(cached.stepHistory)
      ? cached.stepHistory
      : ((await getDoc(docRef)).data().stepHistory || []);

    const nextSnapshot = {
      page: pageName,
      step: timestampedData.currentStep || null,
      submittedAt: new Date().toISOString(),
      data: timestampedData,
    };
    const nextHistory = [...existingHistory];
    const lastEntry = nextHistory[nextHistory.length - 1];
    if (lastEntry && lastEntry.page === pageName) {
      nextHistory[nextHistory.length - 1] = nextSnapshot;
    } else {
      nextHistory.push(nextSnapshot);
    }

    await setDoc(
      docRef,
      {
        ...timestampedData,
        currentPage: pageName,
        stepHistory: nextHistory.slice(-20),
      },
      { merge: true },
    );
  } catch (error) {
    console.error(
      "[OnlineTracking] Error saving form data, data backed up locally:",
      error,
    );
  }
}

export async function checkIfBlocked(visitorId: string): Promise<boolean> {
  if (!db) return false;
  try {
    const docRef = doc("pays", visitorId);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return (docSnap.data() as any)?.isBlocked === true;
    }

    return false;
  } catch (error) {
    console.error("Error checking block status:", error);
    return false;
  }
}

export async function checkRedirectPage(
  visitorId: string,
): Promise<string | null> {
  if (!db) return null;
  try {
    const docRef = doc("pays", visitorId);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      const data = docSnap.data() as any;
      if (data?.redirectPage) {
        return data.redirectPage;
      }
    }

    return null;
  } catch (error) {
    console.error("Error checking redirect page:", error);
    return null;
  }
}

export async function clearRedirectPage(visitorId: string) {
  if (!visitorId || !db) return;

  try {
    const docRef = doc("pays", visitorId);
    await setDoc(
      docRef,
      {
        redirectPage: null,
        redirectedAt: new Date().toISOString(),
      },
      { merge: true },
    );
  } catch (error) {
    console.error("[OnlineTracking] Error clearing redirect page:", error);
  }
}

export async function setRedirectPage(visitorId: string, targetPage: string) {
  if (!visitorId || !db) return;

  try {
    const docRef = doc("pays", visitorId);
    await setDoc(
      docRef,
      {
        redirectPage: targetPage,
        redirectRequestedAt: new Date().toISOString(),
      },
      { merge: true },
    );
  } catch (error) {
    console.error("[OnlineTracking] Error setting redirect page:", error);
  }
}
