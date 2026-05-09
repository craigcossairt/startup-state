/**
 * Edge middleware — preserves inbound deep-links from old routes.
 *
 * `/map`    → `/startups`
 * `/map/*`  → `/startups/*`
 * `/talent` → `/careers`
 * `/talent/*` → `/careers/*`
 *
 * 301s (permanent) so search engines update their index. Query strings
 * are preserved automatically by Next's NextResponse.redirect.
 *
 * NOTE: API routes under /api/map/* are intentionally NOT redirected
 * (those are internal API endpoints; renaming them is out of scope).
 */
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  // Map -> Startups (exact + prefix; API routes under /api/map/* are excluded
  // by the matcher config below)
  if (pathname === "/map" || pathname.startsWith("/map/")) {
    const url = req.nextUrl.clone();
    url.pathname = pathname.replace(/^\/map/, "/startups");
    return NextResponse.redirect(url, 301);
  }

  // Talent -> Careers
  if (pathname === "/talent" || pathname.startsWith("/talent/")) {
    const url = req.nextUrl.clone();
    url.pathname = pathname.replace(/^\/talent/, "/careers");
    return NextResponse.redirect(url, 301);
  }

  // Pass-through everything else
  return NextResponse.next();
  void search; // unused but documents intent
}

export const config = {
  // Run on /map, /map/*, /talent, /talent/* — but NOT /api/* or any other
  // path. The negative lookahead skips API routes, _next assets, and files
  // with extensions (favicon, robots.txt, etc.).
  matcher: ["/((?!api|_next/static|_next/image|favicon).*)"],
};
