import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { getSessionPayload } from "./lib/auth-session"

const PROTECTED_ROUTES = ["/", "/transactions", "/budgets", "/analytics", "/goals", "/settings"]
const PUBLIC_ROUTES = ["/login", "/signup"]

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const token = request.cookies.get("session-token")?.value

  // Verify session payload cryptographically using Web Crypto
  const payload = token ? await getSessionPayload(token) : null
  const isAuthenticated = !!payload

  const isProtectedRoute = PROTECTED_ROUTES.includes(pathname)
  const isPublicRoute = PUBLIC_ROUTES.includes(pathname)

  if (isProtectedRoute && !isAuthenticated) {
    const loginUrl = new URL("/login", request.url)
    return NextResponse.redirect(loginUrl)
  }

  if (isPublicRoute && isAuthenticated) {
    return NextResponse.redirect(new URL("/", request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    "/((?!api|_next/static|_next/image|favicon.ico).*)",
  ],
}
