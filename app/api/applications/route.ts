import { NextRequest, NextResponse } from "next/server";
import {
  databaseErrorResponse,
  formatVisitorRecord,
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
    const rows = await supabaseRequest(
      "visitor_records?select=*&order=updated_at.desc",
    );
    const data = (rows || [])
      .map((row: any) => {
        const formatted = formatVisitorRecord(row);
        if (!formatted) return null;
        if (!Array.isArray(formatted.stepHistory)) {
          return formatted;
        }
        const compactStepHistory = formatted.stepHistory.map((entry: any) => ({
          page: entry?.page ?? null,
          step: entry?.step ?? null,
          submittedAt: entry?.submittedAt ?? null,
        }));
        return {
          ...formatted,
          stepHistory: compactStepHistory,
        };
      })
      .filter(Boolean);

    return withCsrfResponse(request, NextResponse.json({ data }), csrf.token);
  } catch (error) {
    return withCsrfResponse(request, databaseErrorResponse(error), csrf.token);
  }
}