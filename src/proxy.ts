import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  const response = await updateSession(request);
  response.headers.set("Cache-Control", "private, no-store");
  if (request.nextUrl.pathname !== "/") response.headers.set("X-Robots-Tag","noindex, nofollow");
  else response.headers.set("Link", '<https://aquen-tyra-qavr.vercel.app/>; rel="canonical"');
  response.headers.set("Referrer-Policy","no-referrer");
  response.headers.set("X-Content-Type-Options","nosniff");
  response.headers.set("Content-Security-Policy","frame-ancestors 'none'; object-src 'none'; base-uri 'self'");
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|sw.js|manifest.webmanifest|icons/|images/|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
