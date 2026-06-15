import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { authConfig } from "@/lib/auth";
import NextAuth from "next-auth";

const { auth } = NextAuth(authConfig);

const platformRoutes = [
  "/dashboard",
  "/requests",
  "/quotes",
  "/approvals",
  "/dispatch",
  "/payments",
  "/complaints",
  "/settings",
  "/reports",
  "/audit",
  "/users",
];

export default auth((req) => {
  const { nextUrl } = req;
  const isLoggedIn = !!req.auth;
  const pathname = nextUrl.pathname;

  const isPlatformRoute = platformRoutes.some((route) =>
    pathname.startsWith(route)
  );

  const isAuthRoute = pathname === "/login" || pathname === "/register";

  if (isPlatformRoute && !isLoggedIn) {
    return NextResponse.redirect(new URL("/login", nextUrl));
  }

  if (isAuthRoute && isLoggedIn) {
    return NextResponse.redirect(new URL("/dashboard", nextUrl));
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|public).*)"],
};
