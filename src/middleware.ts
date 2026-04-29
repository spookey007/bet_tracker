import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const SESSION_COOKIE = "bt_session";

function isProtectedPath(pathname: string) {
  if (pathname.startsWith("/dashboard")) return true;
  if (pathname === "/bets" || pathname.startsWith("/bets/")) return true;
  if (pathname === "/betting-with-people" || pathname.startsWith("/betting-with-people/")) return true;
  if (pathname === "/reports" || pathname.startsWith("/reports/")) return true;
  return false;
}

export function middleware(request: NextRequest) {
  if (!isProtectedPath(request.nextUrl.pathname)) {
    return NextResponse.next();
  }

  if (!request.cookies.get(SESSION_COOKIE)?.value) {
    const login = new URL("/login", request.url);
    login.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(login);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/bets",
    "/bets/:path*",
    "/betting-with-people",
    "/betting-with-people/:path*",
    "/reports",
    "/reports/:path*",
  ],
};
