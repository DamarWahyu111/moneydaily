import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const publicPaths = ["/masuk", "/daftar", "/lupa-sandi", "/kebijakan-privasi"];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const session = request.cookies.get("kas_session")?.value;
  const isPublic = publicPaths.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );

  if (!session && !isPublic) {
    return NextResponse.redirect(new URL("/masuk", request.url));
  }
  if (session && isPublic) {
    return NextResponse.redirect(new URL("/beranda", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
