import { NextRequest, NextResponse } from "next/server";
import { databaseErrorResponse, supabaseRequest } from "@/lib/supabase-server";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const visitorId = body.visitorId || body.visitor_id;
    const isOnline = body.isOnline ?? body.is_online ?? false;

    if (!visitorId || typeof visitorId !== "string" || visitorId.length > 200) {
      return NextResponse.json({ ok: false }, { status: 400 });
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

    return NextResponse.json({ ok: true });
  } catch (e) {
    return databaseErrorResponse(e);
  }
}
