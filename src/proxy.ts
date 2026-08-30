import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken } from "./lib/auth";

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (
    pathname === "/login" ||
    pathname === "/api/auth" ||
    pathname === "/api/auth/check" ||
    pathname === "/api/health" ||
    // This route validates its own server-to-server bearer secret.
    pathname === "/api/internal/worker/tick" ||
    pathname.startsWith("/_next") ||
    pathname === "/favicon.ico"
  ) {
    return NextResponse.next();
  }

  const session = req.cookies.get("kite_auth")?.value;

  let valid = false;
  try {
    valid = Boolean(session && verifySessionToken(session));
  } catch {
    // A missing signing secret must never grant access.
  }
  if (!valid) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.redirect(new URL("/login", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
