import { NextRequest, NextResponse } from "next/server";
import {
  databaseErrorResponse,
  formatChatMessageRecord,
  supabaseRequest,
} from "@/lib/supabase-server";

export async function GET(request: NextRequest) {
  try {
    const searchParams = new URL(request.url).searchParams;
    const applicationId =
      searchParams.get("applicationId") || searchParams.get("application_id");
    if (!applicationId) {
      return NextResponse.json(
        { error: "applicationId is required" },
        { status: 400 },
      );
    }
    const rows = await supabaseRequest(
      `chat_messages?application_id=eq.${encodeURIComponent(applicationId)}&select=*&order=timestamp.asc`,
    );
    const data = (rows || [])
      .map((row: any) => formatChatMessageRecord(row))
      .filter(Boolean);
    return NextResponse.json({ data });
  } catch (error) {
    return databaseErrorResponse(error);
  }
}