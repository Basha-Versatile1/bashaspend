import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/session";

// Paths that do not require authentication.
const PUBLIC_PAGES = ["/login"];
const PUBLIC_APIS = ["/api/login"];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  const authed = await verifySessionToken(token);

  const isApi = pathname.startsWith("/api");

  // Allow public endpoints through.
  if (PUBLIC_APIS.includes(pathname)) {
    return NextResponse.next();
  }
  if (PUBLIC_PAGES.includes(pathname)) {
    // If already logged in, send them home instead of showing login again.
    if (authed) {
      return NextResponse.redirect(new URL("/", req.url));
    }
    return NextResponse.next();
  }

  // Everything else is protected.
  if (!authed) {
    if (isApi) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.redirect(new URL("/login", req.url));
  }

  return NextResponse.next();
}

export const config = {
  // Run on all routes except Next internals and static assets.
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
