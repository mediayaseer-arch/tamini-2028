"use client"

import { useEffect } from "react"
import { usePathname } from "next/navigation"
import {
  getOrCreateVisitorID,
  initializeVisitorTracking,
  updateVisitorPage,
} from "@/lib/visitor-tracking"
import { getPageTrackingInfo, normalizePathname } from "@/lib/admin-navigation"

const initializedInSession = new Set<string>()

export function useOnlineTracking() {
  const pathname = usePathname()

  useEffect(() => {
    const normalizedPath = normalizePathname(pathname)
    if (normalizedPath === "/dashboard") return

    const visitorId = getOrCreateVisitorID()
    if (!visitorId) return

    const init = async () => {
      if (!initializedInSession.has(visitorId)) {
        initializedInSession.add(visitorId)
        await initializeVisitorTracking(visitorId)
      }
      const { pageName, step } = getPageTrackingInfo(normalizedPath)
      await updateVisitorPage(visitorId, pageName, step)
    }

    void init()
  }, [pathname])
}
