import { NextResponse } from "next/server";

const TOKEN_COOKIE = "lms_token";
const USER_COOKIE  = "lms_user";
const META_COOKIE  = "lms_meta"; // capabilities + sponsor (client-readable)

// Reachable without auth.
// `/verify` is public by design: a certificate holder scanning the QR on a
// printed certificate has no account and must not be sent to a login screen.
const PUBLIC_PATHS = ["/login", "/register", "/forgot-password", "/reset-password", "/set-password", "/verify"];
// Of those, only these bounce an already-authenticated user to their portal.
// Password-flow pages stay reachable even with a stale session (email-link clicks).
const AUTH_REDIRECT_PATHS = ["/login", "/register"];

// Default landing portal per role (API.md §4.4: route by role).
const PORTAL_HOME = {
  admin:   "/admin/dashboard",
  trainer: "/trainer/dashboard",
  sponsor: "/sponsor/dashboard",
  learner: "/dashboard",
};

// Which portal a path belongs to. The learner portal owns the un-prefixed
// authenticated routes.
function portalOf(pathname) {
  if (pathname.startsWith("/admin")) return "admin";
  if (pathname.startsWith("/trainer")) return "trainer";
  if (pathname.startsWith("/sponsor")) return "sponsor";
  return "learner";
}

// Which portals this session may enter. The default landing portal (role) is
// always allowed; sponsor and learner are ADDITIONALLY granted by capabilities
// (an account can be both — e.g. someone who attends a course and also sponsors
// others). admin/trainer stay strict to the assigned role. Capabilities come
// from the client-readable meta cookie; like the role cookie this is UX routing
// only — the backend's JWT guards are the real access control.
function portalAccess(role, capabilities) {
  const caps = capabilities || {};
  return {
    admin:   role === "admin",
    trainer: role === "trainer",
    sponsor: role === "sponsor" || caps.sponsor === true,
    learner: role === "learner" || caps.learner === true,
  };
}

export function middleware(request) {
  const { pathname } = request.nextUrl;

  const tokenCookie = request.cookies.get(TOKEN_COOKIE);
  const userCookie  = request.cookies.get(USER_COOKIE);
  const metaCookie  = request.cookies.get(META_COOKIE);

  let user = null;
  if (userCookie?.value) {
    try {
      user = JSON.parse(decodeURIComponent(userCookie.value));
    } catch {
      // Invalid cookie — treat as unauthenticated
    }
  }

  let capabilities = null;
  if (metaCookie?.value) {
    try {
      capabilities = JSON.parse(decodeURIComponent(metaCookie.value))?.capabilities ?? null;
    } catch {
      // Invalid meta cookie — fall back to role-only access below.
    }
  }

  // Both cookies must be present (token can expire while user cookie is still valid)
  const isAuthenticated = !!tokenCookie?.value && !!user;
  const role = user?.role;
  const home = PORTAL_HOME[role] ?? "/dashboard";

  // ── Public paths ──
  if (PUBLIC_PATHS.some((path) => pathname.startsWith(path))) {
    // Only send authenticated users away from login/register — never from the
    // password-setup/reset pages (they may be following an email link).
    if (isAuthenticated && AUTH_REDIRECT_PATHS.some((path) => pathname.startsWith(path))) {
      return NextResponse.redirect(new URL(home, request.url));
    }
    return NextResponse.next();
  }

  // ── Protected paths — require auth ──
  if (!isAuthenticated) {
    const response = NextResponse.redirect(new URL("/login", request.url));
    response.cookies.delete(TOKEN_COOKIE);
    response.cookies.delete(USER_COOKIE);
    return response;
  }

  // ── Capability-based route protection ──
  // The request's target portal must be one this session may enter. A dual
  // learner+sponsor account can browse both portals; everyone else is kept to
  // the portal(s) their role/capabilities allow, landing on their role's home.
  const access = portalAccess(role, capabilities);
  const target = portalOf(pathname);
  if (!access[target]) {
    return NextResponse.redirect(new URL(home, request.url));
  }

  return NextResponse.next();
}

export const config = {
  // Exclude `/api/*` — API route handlers authenticate independently (they read
  // the session cookie and return JSON 401s). Letting the auth middleware run on
  // them would 307-redirect fetches to /login or a role's home page, so the
  // browser receives HTML instead of JSON and the request breaks.
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
