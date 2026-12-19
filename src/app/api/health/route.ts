import { NextResponse } from "next/server";
import { isSupabaseConfiguredServer } from "@/lib/supabase/server";

export async function GET() {
  const supabaseConfigured = isSupabaseConfiguredServer();
  return NextResponse.json({
    status: "ok",
    service: "aquentyra",
    mode: supabaseConfigured ? "supabase" : "demo",
    timestamp: new Date().toISOString(),
  });
}
