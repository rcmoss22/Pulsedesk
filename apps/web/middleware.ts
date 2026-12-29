import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if ((path.startsWith("/studio") || path.startsWith("/admin")) && !request.cookies.get("pd_session")) {
    const login = new URL("/login", request.url);
    login.searchParams.set("next", path);
    return NextResponse.redirect(login);
  }
  if (path.startsWith("/studio") || path.startsWith("/admin") || path.startsWith("/api/admin") || path.startsWith("/preview")) {
    const response = NextResponse.next();
    response.headers.set("x-robots-tag", "noindex, nofollow");
    return response;
  }
  return NextResponse.next();
}

export const config = { matcher: ["/studio/:path*", "/admin/:path*", "/api/admin/:path*", "/preview/:path*"] };
