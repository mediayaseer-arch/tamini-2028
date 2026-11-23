import { NextRequest, NextResponse } from "next/server";
import { databaseErrorResponse, supabaseRequest } from "@/lib/supabase-server";
import { isSuspiciousBotUserAgent } from "@/lib/bot-protection";

export async function POST(req: NextRequest) {
  try {
    if (isSuspiciousBotUserAgent(req.headers.get("user-agent"))) {
      return NextResponse.json({ ok: false }, { status: 403 });
    }

    const body = await req.json();
    const page =
      typeof body.page === "string" ? body.page.slice(0, 500) : null;
    const visitorIdRaw = body.visitor_id ?? body.visitorId;
    const visitorId =
      typeof visitorIdRaw === "string" && visitorIdRaw
        ? visitorIdRaw.slice(0, 200)
        : null;
    const eventNameRaw = body.event_name ?? body.eventName;
    const eventName =
      typeof eventNameRaw === "string" && eventNameRaw
        ? eventNameRaw.slice(0, 100)
        : "page_view";
    const metadata =
      body.metadata &&
      typeof body.metadata === "object" &&
      !Array.isArray(body.metadata)
        ? body.metadata
        : {};

    const rows = await supabaseRequest("page_view_events", {
      method: "POST",
      body: JSON.stringify({
        page,
        visitor_id: visitorId,
        event_name: eventName,
        metadata,
      }),
    });

    return NextResponse.json({ ok: true, data: rows?.[0] || null });
  } catch (error) {
    return databaseErrorResponse(error);
  }
}
