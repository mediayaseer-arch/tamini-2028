import { NextResponse } from "next/server";

export async function POST() {
  // page_view_events storage is disabled
  return NextResponse.json({ ok: true, disabled: true, data: null });
}
