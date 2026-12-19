import { NextResponse } from "next/server";
import { createClient, isSupabaseConfiguredServer } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/dashboard";
  const safeNext = ["/onboarding","/auth/reset-password"].includes(next) ? next : "/dashboard";

  if (!isSupabaseConfiguredServer()) {
    return NextResponse.redirect(`${origin}/auth/login`);
  }

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${safeNext}`);
    }
  }

  if (safeNext === "/auth/reset-password") {
    return NextResponse.redirect(new URL("/auth/forgot-password?error=invalid_link", origin));
  }
  return NextResponse.redirect(`${origin}/auth/login?error=auth_callback_failed`);
}
