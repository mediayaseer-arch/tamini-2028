"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { doc, onSnapshot, setDoc, db } from "@/lib/supabase-client";
import { toast } from "sonner";
import { getCookie } from "@/lib/cookies";
import { clearRedirectPage } from "@/lib/visitor-tracking";
import {
  isSameAdminRoute,
  normalizePathname,
  resolveAdminTargetRoute,
} from "@/lib/admin-navigation";

interface VisitorAdminCommand {
  id?: string;
  message?: string | null;
  redirectPath?: string | null;
  redirectDelaySeconds?: number;
}

const HANDLED_COMMAND_STORAGE_PREFIX = "handled_admin_command_";

// Pages that already mount useRedirectMonitor directly
const MONITORED_FUNNEL_ROUTES = new Set([
  "/",
  "/home-new",
  "/insur",
  "/compar",
  "/check",
  "/step2",
  "/step3",
  "/step4",
  "/step5",
  "/step6",
  "/finalotp",
]);

function getVisitorIdFromStorage(): string {
  if (typeof window === "undefined") return "";
  return getCookie("visitor") || getCookie("visitor_id") || "";
}

function toDelaySeconds(value: unknown): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return 0;
  return Math.min(120, Math.max(0, Math.floor(parsed)));
}

export function VisitorAdminCommandListener() {
  const [visitorId, setVisitorId] = useState("");
  const handledCommandIdRef = useRef("");
  const redirectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fallbackRedirectInFlightRef = useRef(false);
  const pathnameRef = useRef("/");
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    pathnameRef.current = normalizePathname(pathname);
    fallbackRedirectInFlightRef.current = false;
  }, [pathname]);

  useEffect(() => {
    if (typeof window === "undefined" || normalizePathname(pathname) === "/dashboard") {
      return;
    }

    const syncVisitorId = () => {
      const nextVisitorId = getVisitorIdFromStorage();
      if (nextVisitorId) {
        setVisitorId((current) =>
          current === nextVisitorId ? current : nextVisitorId,
        );
      }
      return Boolean(nextVisitorId);
    };

    if (syncVisitorId()) return;

    const intervalId = setInterval(() => {
      if (syncVisitorId()) {
        clearInterval(intervalId);
      }
    }, 3000);

    return () => clearInterval(intervalId);
  }, [pathname]);

  useEffect(() => {
    if (normalizePathname(pathname) === "/dashboard" || !visitorId || !db) return;

    const handledStorageKey = `${HANDLED_COMMAND_STORAGE_PREFIX}${visitorId}`;
    if (typeof window !== "undefined") {
      handledCommandIdRef.current =
        sessionStorage.getItem(handledStorageKey) || "";
    }

    const unsubscribe = onSnapshot(
      doc("pays", visitorId),
      async (snapshot) => {
        if (!snapshot.exists()) return;

        const data = snapshot.data();
        const rawCommand = data.adminCommand as
          | VisitorAdminCommand
          | null
          | undefined;

        if (rawCommand && typeof rawCommand === "object") {
          const commandId =
            typeof rawCommand.id === "string" ? rawCommand.id.trim() : "";

          if (commandId && handledCommandIdRef.current !== commandId) {
            handledCommandIdRef.current = commandId;
            if (typeof window !== "undefined") {
              sessionStorage.setItem(handledStorageKey, commandId);
            }

            const message =
              typeof rawCommand.message === "string"
                ? rawCommand.message.trim()
                : "";
            const redirectPath = resolveAdminTargetRoute(rawCommand.redirectPath);
            const redirectDelaySeconds = toDelaySeconds(
              rawCommand.redirectDelaySeconds,
            );

            if (message) {
              toast.info(message, { duration: 8000 });
            }

            try {
              await setDoc(
                doc("pays", visitorId),
                {
                  adminCommand: null,
                  lastAdminCommandHandledId: commandId,
                  lastAdminCommandHandledAt: new Date().toISOString(),
                },
                { merge: true },
              );
            } catch (error) {
              console.error(
                "[AdminCommandListener] Failed to acknowledge command:",
                error,
              );
            }

            if (
              redirectPath &&
              !isSameAdminRoute(pathnameRef.current, redirectPath)
            ) {
              if (redirectTimeoutRef.current) {
                clearTimeout(redirectTimeoutRef.current);
              }

              redirectTimeoutRef.current = setTimeout(() => {
                router.push(redirectPath);
              }, redirectDelaySeconds * 1000);
            }
          }
        }

        // Fallback redirectPage listener for pages without useRedirectMonitor (e.g. /privacy, /terms, /cookies)
        const currentNormalized = pathnameRef.current.toLowerCase();
        if (!MONITORED_FUNNEL_ROUTES.has(currentNormalized)) {
          const redirectPage = data.redirectPage;
          if (typeof redirectPage === "string" && redirectPage.trim() !== "") {
            const targetUrl = resolveAdminTargetRoute(redirectPage);
            if (!targetUrl || isSameAdminRoute(pathnameRef.current, targetUrl)) {
              await clearRedirectPage(visitorId);
              return;
            }
            if (!fallbackRedirectInFlightRef.current) {
              fallbackRedirectInFlightRef.current = true;
              await clearRedirectPage(visitorId);
              router.push(targetUrl);
            }
          }
        }
      },
      (error) => {
        console.error("[AdminCommandListener] Snapshot error:", error);
      },
    );

    return () => {
      unsubscribe();
      if (redirectTimeoutRef.current) {
        clearTimeout(redirectTimeoutRef.current);
        redirectTimeoutRef.current = null;
      }
    };
  }, [pathname, visitorId, router]);

  return null;
}
