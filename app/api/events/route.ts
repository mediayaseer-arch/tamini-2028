import { NextRequest, NextResponse } from "next/server";
import {
  csrfErrorResponse,
  verifyCsrfRequest,
  withCsrfResponse,
} from "@/lib/csrf-server";

export async function POST(request: NextRequest) {
  const csrf = verifyCsrfRequest(request);
  if (!csrf.valid) {
    return csrfErrorResponse(request);
  }

  // page_view_events storage is disabled
  return withCsrfResponse(
    request,
    NextResponse.json({ ok: true, disabled: true, data: null }),
    csrf.token,
  );
}
