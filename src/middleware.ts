/**
 * Edge middleware — preserves inbound deep-links from old routes
 * after the M1 + M5 IA reshuffle.
 *
 * `/map`        → `/startups`
 * `/map/*`      → `/startups/*`
 * `/talent`     → `/careers`
 * `/talent/*`   → `/careers/*`
 * `/journey`    → `/playbook`           (M5 — Playbook subsumes Journey)
 * `/journey/*`  → `/playbook` (lossy)   (anchors don't deep-link cleanly)
 * `/navigator`  → `/playbook`           (M5 — Playbook subsumes Navigator)
 * `/navigator/*` → `/playbook/*`        (rare; pass through tail)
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
  const { pathname } = req.nextUrl;

  // Map -> Startups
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

  // Journey -> Playbook (Playbook subsumes Journey entirely; the old
  // /journey page had hash anchors per stage which we collapse to
  // /playbook landing — visitor picks the stage there)
  if (pathname === "/journey" || pathname.startsWith("/journey/")) {
    const url = req.nextUrl.clone();
    url.pathname = "/playbook";
    return NextResponse.redirect(url, 301);
  }

  // Navigator -> Playbook (Navigator's persona-form is now the persona
  // bar inside Playbook; URL persona params survive the redirect via
  // NextResponse query-string passthrough)
  if (pathname === "/navigator" || pathname.startsWith("/navigator/")) {
    const url = req.nextUrl.clone();
    url.pathname = "/playbook";
    return NextResponse.redirect(url, 301);
  }

  return NextResponse.next();
}

export const config = {
  // Run on /map, /map/*, /talent, /talent/* — but NOT /api/* or any other
  // path. The negative lookahead skips API routes, _next assets, and files
  // with extensions (favicon, robots.txt, etc.).
  matcher: ["/((?!api|_next/static|_next/image|favicon).*)"],
};
