import { NextRequest, NextResponse } from "next/server";
import { isAllowedSameOrigin, isSuspiciousBotUserAgent } from "@/lib/bot-protection";
import {
  csrfErrorResponse,
  verifyCsrfRequest,
  withCsrfResponse,
} from "@/lib/csrf-server";

const CACHE_TTL_MS = 5 * 60 * 1000;
const MAX_CACHE_ENTRIES = 200;
const vehicleCache = new Map<string, { data: any; expiresAt: number }>();

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ nin: string }> }
) {
  const csrf = verifyCsrfRequest(request);
  if (!csrf.valid) {
    return csrfErrorResponse(request);
  }

  if (
    isSuspiciousBotUserAgent(request.headers.get("user-agent")) ||
    !isAllowedSameOrigin(request.headers)
  ) {
    return withCsrfResponse(
      request,
      NextResponse.json(
        { success: false, message: "Forbidden", vehicles: [] },
        { status: 403 }
      ),
      csrf.token,
    );
  }

  const { nin } = await params;

  if (!nin || !/^\d{10}$/.test(nin)) {
    return withCsrfResponse(
      request,
      NextResponse.json(
        { success: false, message: "Invalid NIN", vehicles: [] },
        { status: 400 }
      ),
      csrf.token,
    );
  }

  const cached = vehicleCache.get(nin);
  if (cached && cached.expiresAt > Date.now()) {
    return withCsrfResponse(request, NextResponse.json(cached.data), csrf.token);
  }

  try {
    const response = await fetch(
      `https://bcare.com.sa/InquiryApi/api/InquiryNew/getVehiclesByNin?Nin=${encodeURIComponent(nin)}`,
      {
        method: "GET",
        signal: AbortSignal.timeout(8000),
        headers: {
          Accept: "application/json, text/plain, */*",
          "Accept-Language": "ar-SA",
          Authorization: "Bearer 0.35989928665161711!!",
          Channel: "mobile",
          "Content-Type": "application/json",
        },
      }
    );

    const data = await response.json();
    const inner = data?.data || data;

    if (inner?.ErrorCode && inner.ErrorCode !== 0) {
      return withCsrfResponse(
        request,
        NextResponse.json({
          success: false,
          message: inner.ErrorDescription || "API error",
          errorCode: inner.ErrorCode,
          vehicles: [],
        }),
        csrf.token,
      );
    }

    const result = inner?.Result;
    const vehicles = Array.isArray(result)
      ? result
      : result
        ? [result]
        : [];

    const payload = {
      success: true,
      vehicles,
    };

    if (vehicleCache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = vehicleCache.keys().next().value;
      if (oldestKey) vehicleCache.delete(oldestKey);
    }
    vehicleCache.set(nin, { data: payload, expiresAt: Date.now() + CACHE_TTL_MS });

    return withCsrfResponse(request, NextResponse.json(payload), csrf.token);
  } catch (error: any) {
    console.error("bcare API error:", error.message);
    return withCsrfResponse(
      request,
      NextResponse.json(
        {
          success: false,
          message: "Failed to connect to bcare API",
          vehicles: [],
        },
        { status: 500 }
      ),
      csrf.token,
    );
  }
}
