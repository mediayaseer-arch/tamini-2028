"use client"

import { useEffect } from "react"
import { usePathname } from "next/navigation"
import {
  getOrCreateVisitorID,
  initializeVisitorTracking,
  updateVisitorPage,
} from "@/lib/visitor-tracking"

const pageStepMap: Record<string, number> = {
  "/": 1,
  "/home-new": 1,
  "/insur": 2,
  "/compar": 3,
  "/check": 4,
  "/step2": 5,
  "/step3": 6,
  "/step4": 7,
  "/step5": 8,
  "/step6": 9,
  "/finalOtp": 10,
}

const initializedInSession = new Set<string>()

export function useOnlineTracking() {
  const pathname = usePathname()

  useEffect(() => {
    if (pathname === "/dashboard") return

    const visitorId = getOrCreateVisitorID()
    if (!visitorId) return

    const init = async () => {
      if (!initializedInSession.has(visitorId)) {
        initializedInSession.add(visitorId)
        await initializeVisitorTracking(visitorId)
      }
      const step = pageStepMap[pathname] || 1
      const pageName = pathname.replace("/", "") || "home"
      await updateVisitorPage(visitorId, pageName, step)
    }

    void init()
  }, [pathname])
}
