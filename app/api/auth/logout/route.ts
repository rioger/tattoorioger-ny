import { type NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth"
import { logAuditEvent } from "@/lib/audit"

export async function POST(request: NextRequest) {
  // Obtener el usuario actual antes de cerrar la sesión
  const user = await getCurrentUser(request)

  // Registrar el evento de cierre de sesión
  logAuditEvent("logout", user, request)

  const response = NextResponse.json({ success: true })

  // Eliminar la cookie de autenticación
  response.cookies.set({
    name: "auth_token",
    value: "",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: 0,
    path: "/",
  })

  // Eliminar la cookie CSRF
  response.cookies.set({
    name: "csrf_token",
    value: "",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: 0,
    path: "/",
  })

  return response
}

