import { NextResponse } from "next/server";
import { databaseErrorResponse, supabaseRequest } from "@/lib/supabase-server";

export async function GET() {
  try {
    const rows = await supabaseRequest("pays?select=*&order=id.desc");
    const data = (rows || []).map((row: any) => {
      const payload = row.payload || {};
      if (!Array.isArray(payload.stepHistory)) {
        return { id: row.id, ...payload };
      }
      const compactStepHistory = payload.stepHistory.map((entry: any) => ({
        page: entry?.page ?? null,
        step: entry?.step ?? null,
        submittedAt: entry?.submittedAt ?? null,
      }));
      return {
        id: row.id,
        ...payload,
        stepHistory: compactStepHistory,
      };
    });
    return NextResponse.json({ data });
  } catch (error) {
    return databaseErrorResponse(error);
  }
}