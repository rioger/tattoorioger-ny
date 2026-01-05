import { type NextRequest, NextResponse } from "next/server"
import { authenticateUser, createToken, credentialsSchema, setAuthCookie, setCsrfCookie } from "@/lib/auth"
import { logAuditEvent } from "@/lib/audit"

export async function POST(request: NextRequest) {
  try {
    // Parsear y validar el cuerpo de la solicitud
    const body = await request.json()
    const result = credentialsSchema.safeParse(body)

    if (!result.success) {
      // Registrar intento fallido de inicio de sesión debido a datos inválidos
      logAuditEvent("login_failure", null, request, {
        reason: "invalid_credentials_format",
        validationErrors: result.error.format(),
      })

      return NextResponse.json({ error: "Credenciales inválidas", details: result.error.format() }, { status: 400 })
    }

    // Autenticar al usuario
    const user = await authenticateUser(result.data)

    if (!user) {
      // Registrar intento fallido de inicio de sesión
      logAuditEvent("login_failure", null, request, {
        reason: "invalid_credentials",
        attemptedUsername: result.data.username,
      })

      // Esperar un tiempo aleatorio para mitigar ataques de temporización
      await new Promise((resolve) => setTimeout(resolve, Math.random() * 500 + 500))

      return NextResponse.json({ error: "Credenciales incorrectas" }, { status: 401 })
    }

    // Registrar inicio de sesión exitoso
    logAuditEvent("login_success", user, request, { method: "password" })

    // Crear token JWT
    const token = await createToken(user)

    // Crear respuesta
    const response = NextResponse.json(
      {
        success: true,
        user: {
          username: user.username,
          role: user.role,
        },
        // Incluir el token CSRF en la respuesta
        csrfToken: setCsrfCookie(),
      },
      { status: 200 },
    )

    // Establecer cookie de autenticación
    setAuthCookie(response, token)

    return response
  } catch (error) {
    console.error("Error en login:", error)

    // Registrar error interno
    logAuditEvent("login_failure", null, request, {
      reason: "internal_error",
      errorMessage: error instanceof Error ? error.message : "Error desconocido",
    })

    return NextResponse.json({ error: "Error al procesar la solicitud" }, { status: 500 })
  }
}

