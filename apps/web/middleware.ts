import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const privatePath = path === "/studio" || path.startsWith("/studio/") || path.startsWith("/admin") || path.startsWith("/api/admin") || path.startsWith("/api/studio") || path.startsWith("/preview");
  if (privatePath && !request.cookies.get("pd_session")) {
    if (path.startsWith("/api/")) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
    const login = new URL("/login", request.url);
    login.searchParams.set("next", path);
    return NextResponse.redirect(login);
  }
  if (privatePath) {
    const response = NextResponse.next();
    response.headers.set("x-robots-tag", "noindex, nofollow");
    return response;
  }
  return NextResponse.next();
}

export const config = { matcher: ["/studio", "/studio/:path*", "/admin/:path*", "/api/admin/:path*", "/api/studio/:path*", "/preview/:path*"] };
