import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const protectedPrefixes = ["/dashboard", "/projects", "/project", "/editor", "/assembly", "/simulation", "/cam", "/settings"];

export function middleware(request: NextRequest) {
  if (!protectedPrefixes.some((prefix) => request.nextUrl.pathname.startsWith(prefix))) {
    return NextResponse.next();
  }

  const hasAuthCookie = request.cookies.getAll().some((cookie) => cookie.name.includes("sb-"));
  if (hasAuthCookie) return NextResponse.next();

  const loginUrl = new URL("/auth/login", request.url);
  loginUrl.searchParams.set("redirect", request.nextUrl.pathname);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/dashboard/:path*", "/projects/:path*", "/project/:path*", "/editor/:path*", "/assembly/:path*", "/simulation/:path*", "/cam/:path*", "/settings/:path*"],
};
