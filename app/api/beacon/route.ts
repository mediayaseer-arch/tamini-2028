import { NextRequest, NextResponse } from "next/server";
import { databaseErrorResponse, supabaseRequest } from "@/lib/supabase-server";
import {
  csrfErrorResponse,
  verifyCsrfRequest,
  withCsrfResponse,
} from "@/lib/csrf-server";

export async function POST(req: NextRequest) {
  const csrf = verifyCsrfRequest(req);
  if (!csrf.valid) {
    return csrfErrorResponse(req);
  }

  try {
    const body = await req.json();
    const visitorId = body.visitorId || body.visitor_id;
    const isOnline = body.isOnline ?? body.is_online ?? false;

    if (!visitorId || typeof visitorId !== "string" || visitorId.length > 200) {
      return withCsrfResponse(
        req,
        NextResponse.json({ ok: false }, { status: 400 }),
        csrf.token,
      );
    }

    await supabaseRequest(
      `visitor_records?visitor_id=eq.${encodeURIComponent(visitorId)}`,
      {
        method: "PATCH",
        body: JSON.stringify({
          is_online: Boolean(isOnline),
          updated_at: new Date().toISOString(),
        }),
      },
    );

    return withCsrfResponse(req, NextResponse.json({ ok: true }), csrf.token);
  } catch (e) {
    return withCsrfResponse(req, databaseErrorResponse(e), csrf.token);
  }
}
