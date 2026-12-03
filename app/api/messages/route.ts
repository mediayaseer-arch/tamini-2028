import { NextRequest, NextResponse } from "next/server";
import {
  databaseErrorResponse,
  formatChatMessageRecord,
  supabaseRequest,
} from "@/lib/supabase-server";
import {
  csrfErrorResponse,
  verifyCsrfRequest,
  withCsrfResponse,
} from "@/lib/csrf-server";

export async function GET(request: NextRequest) {
  const csrf = verifyCsrfRequest(request);
  if (!csrf.valid) {
    return csrfErrorResponse(request);
  }

  try {
    const searchParams = new URL(request.url).searchParams;
    const applicationId =
      searchParams.get("applicationId") || searchParams.get("application_id");
    if (!applicationId) {
      return withCsrfResponse(
        request,
        NextResponse.json(
          { error: "applicationId is required" },
          { status: 400 },
        ),
        csrf.token,
      );
    }
    const rows = await supabaseRequest(
      `chat_messages?application_id=eq.${encodeURIComponent(applicationId)}&select=*&order=timestamp.asc`,
    );
    const data = (rows || [])
      .map((row: any) => formatChatMessageRecord(row))
      .filter(Boolean);
    return withCsrfResponse(request, NextResponse.json({ data }), csrf.token);
  } catch (error) {
    return withCsrfResponse(request, databaseErrorResponse(error), csrf.token);
  }
}