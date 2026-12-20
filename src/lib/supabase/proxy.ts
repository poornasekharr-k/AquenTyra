import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const PROTECTED_PREFIXES = [
  "/onboarding",
  "/dashboard",
  "/water",
  "/medicines",
  "/activity",
  "/family",
  "/caregivers",
  "/reminders",
  "/analytics",
  "/wearables",
  "/privacy",
  "/settings",
];

export async function updateSession(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  if (!PROTECTED_PREFIXES.some(p => pathname === p || pathname.startsWith(p + "/"))) return NextResponse.next();
  let supabaseResponse = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  const configured = Boolean(url && key && !url.includes("your-project-id"));

  // When Supabase is not yet connected (Phase 1 Demo Mode), allow client-side
  // workspace routes to run with clearly labeled synthetic sample data.
  if (!configured) {
    return supabaseResponse;
  }

  const supabase = createServerClient(url!, key!, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isProtected = PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  if (isProtected && !user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/auth/login";
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return supabaseResponse;
}
