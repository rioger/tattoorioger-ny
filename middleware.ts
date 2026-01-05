import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { getCurrentUser } from "./lib/auth"
import { logAuditEvent } from "./lib/audit"

// Rutas que requieren autenticación
const PROTECTED_ROUTES = ["/admin", "/api/submissions"]

// Rutas públicas dentro de /admin
const PUBLIC_ADMIN_ROUTES = ["/admin/login"]

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Verificar si la ruta requiere autenticación
  const isProtectedRoute = PROTECTED_ROUTES.some((route) => pathname.startsWith(route))

  // Verificar si es una ruta pública dentro de /admin
  const isPublicAdminRoute = PUBLIC_ADMIN_ROUTES.some((route) => pathname.startsWith(route))

  // Si es una ruta pública, permitir el acceso
  if (!isProtectedRoute || isPublicAdminRoute) {
    return NextResponse.next()
  }

  // Verificar la autenticación
  const user = await getCurrentUser(request)

  // Si no hay usuario autenticado, registrar intento de acceso no autorizado
  if (!user) {
    logAuditEvent("unauthorized_access_attempt", null, request, {
      targetPath: pathname,
      method: request.method,
    })

    const url = new URL("/admin/login", request.url)
    url.searchParams.set("from", pathname)
    return NextResponse.redirect(url)
  }

  // Usuario autenticado, registrar acceso a área administrativa
  if (pathname.startsWith("/admin")) {
    logAuditEvent("admin_access", user, request, {
      path: pathname,
      method: request.method,
    })
  }

  // Para rutas de API, verificar el token CSRF en métodos no seguros
  if (pathname.startsWith("/api/") && ["POST", "PATCH", "DELETE"].includes(request.method)) {
    // Implementar verificación CSRF aquí si es necesario
    // const isValidCsrf = verifyCsrfToken(request)
    // if (!isValidCsrf) {
    //   logAuditEvent(
    //     'unauthorized_access_attempt',
    //     user,
    //     request,
    //     {
    //       reason: 'invalid_csrf_token',
    //       path: pathname,
    //       method: request.method
    //     }
    //   )
    //
    //   return new NextResponse(
    //     JSON.stringify({ error: 'Invalid CSRF token' }),
    //     { status: 403, headers: { 'Content-Type': 'application/json' } }
    //   )
    // }
  }

  // Usuario autenticado, permitir el acceso
  return NextResponse.next()
}

export const config = {
  matcher: ["/admin/:path*", "/api/:path*"],
}

