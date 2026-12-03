/**
 * Hook to monitor redirect requests from admin dashboard
 * Checks Supabase for redirectPage field and legacy currentStep transitions and navigates cleanly
 */

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { clearRedirectPage } from "@/lib/visitor-tracking";
import { db, doc, onSnapshot } from "@/lib/supabase-client";
import {
  isSameAdminRoute,
  normalizePathname,
  resolveAdminTargetRoute,
} from "@/lib/admin-navigation";

interface UseRedirectMonitorProps {
  visitorId: string;
  currentPage: string;
}

export function useRedirectMonitor({
  visitorId,
  currentPage,
}: UseRedirectMonitorProps) {
  const router = useRouter();
  const pathname = usePathname();
  const initialSnapshotSeenRef = useRef(false);
  const lastStepRef = useRef<unknown>(undefined);
  const redirectInFlightRef = useRef(false);
  const activeRouteRef = useRef<string>(normalizePathname(pathname));

  useEffect(() => {
    activeRouteRef.current = normalizePathname(pathname);
    redirectInFlightRef.current = false;
  }, [pathname]);

  useEffect(() => {
    if (!visitorId || !db) return;

    initialSnapshotSeenRef.current = false;
    lastStepRef.current = undefined;
    redirectInFlightRef.current = false;

    const unsubscribe = onSnapshot(
      doc("pays", visitorId),
      async (snapshot) => {
        if (!snapshot.exists()) return;

        const data = snapshot.data();
        const redirectPage = data.redirectPage;
        const currentStep = data.currentStep;

        const isInitial = !initialSnapshotSeenRef.current;
        initialSnapshotSeenRef.current = true;
        const prevStep = lastStepRef.current;
        lastStepRef.current = currentStep;

        const currentRoute = activeRouteRef.current;

        // Primary system: redirectPage field (supports all aliases and internal routes)
        if (typeof redirectPage === "string" && redirectPage.trim() !== "") {
          const targetUrl = resolveAdminTargetRoute(redirectPage);

          if (!targetUrl) {
            await clearRedirectPage(visitorId);
            return;
          }

          if (isSameAdminRoute(currentRoute, targetUrl)) {
            await clearRedirectPage(visitorId);
            return;
          }

          if (redirectInFlightRef.current) return;
          redirectInFlightRef.current = true;

          await clearRedirectPage(visitorId);
          router.push(targetUrl);
          return;
        }

        // Legacy system: Only redirect when string currentStep actively changes after mount
        if (
          !isInitial &&
          typeof currentStep === "string" &&
          currentStep.trim() !== "" &&
          currentStep !== prevStep
        ) {
          const targetUrl = resolveAdminTargetRoute(currentStep);
          if (targetUrl && !isSameAdminRoute(currentRoute, targetUrl)) {
            if (currentPage && currentStep === currentPage) return;
            if (redirectInFlightRef.current) return;
            redirectInFlightRef.current = true;
            router.push(targetUrl);
          }
        }
      },
      (error) => {
        console.error("Error monitoring redirect:", error);
      },
    );

    return () => unsubscribe();
  }, [visitorId, currentPage, router]);
}
