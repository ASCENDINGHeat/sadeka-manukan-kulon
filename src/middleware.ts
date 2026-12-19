import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth-edge";

const PUBLIC_PATHS = new Set([
  "/login",
  "/register",
  "/api/auth/login",
  "/api/auth/register",
  "/api/health",
]);

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (
    pathname.startsWith("/_next") ||
    pathname === "/favicon.ico" ||
    pathname.startsWith("/images")
  ) {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = token ? await verifySessionToken(token) : null;

  // Redirect already logged-in users away from auth pages
  if (pathname === "/login" || pathname === "/register") {
    if (session) {
      return NextResponse.redirect(new URL("/", request.url));
    }
    return NextResponse.next();
  }

  if (PUBLIC_PATHS.has(pathname)) {
    return NextResponse.next();
  }

  if (!session) {
    const isBrowserFileNavigation =
      pathname.startsWith("/api/files/") &&
      (request.headers.get("accept")?.includes("text/html") ||
        request.headers.get("sec-fetch-mode") === "navigate");

    if (pathname.startsWith("/api/") && !isBrowserFileNavigation) {
      return NextResponse.json(
        {
          error: {
            code: "UNAUTHORIZED",
            message: "Sesi tidak valid atau telah berakhir. Silakan masuk kembali.",
          },
        },
        { status: 401 }
      );
    }

    const loginUrl = new URL("/login", request.url);
    const redirectTarget = `${pathname}${search}`;
    if (redirectTarget && redirectTarget !== "/") {
      loginUrl.searchParams.set("redirect", redirectTarget);
    }
    return NextResponse.redirect(loginUrl, 307);
  }

  const response = NextResponse.next();
  // TCPRI-02 / NFR-05.1: prevent bfcache/HTTP cache from showing protected pages after logout
  response.headers.set(
    "Cache-Control",
    "no-store, no-cache, must-revalidate, private"
  );
  response.headers.set("Pragma", "no-cache");
  response.headers.set("Expires", "0");
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
