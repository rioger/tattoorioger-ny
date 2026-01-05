import { cookies } from "next/headers"
import type { NextRequest, NextResponse } from "next/server"
import * as jose from "jose"
import { z } from "zod"
import { v4 as uuidv4 } from "uuid"

// Esquema de validación para credenciales
export const credentialsSchema = z.object({
  username: z.string().min(1, "El nombre de usuario es requerido"),
  password: z.string().min(1, "La contraseña es requerida"),
})

// Esquema para el usuario
export const userSchema = z.object({
  id: z.string(),
  username: z.string(),
  role: z.enum(["admin"]),
})

export type User = z.infer<typeof userSchema>

// Clave secreta para firmar los tokens JWT
// En producción, esto debería estar en variables de entorno
const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET || "your-secret-key-min-32-chars-long!!")

// Tiempo de expiración del token (8 horas)
const TOKEN_EXPIRATION = "8h"

// Función para crear un token JWT
export async function createToken(user: User): Promise<string> {
  return await new jose.SignJWT({ sub: user.id, username: user.username, role: user.role })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(TOKEN_EXPIRATION)
    .sign(JWT_SECRET)
}

// Función para verificar un token JWT
export async function verifyToken(token: string): Promise<User | null> {
  try {
    const { payload } = await jose.jwtVerify(token, JWT_SECRET)

    // Validar que el payload tenga la estructura esperada
    const result = userSchema.safeParse({
      id: payload.sub,
      username: payload.username,
      role: payload.role,
    })

    if (!result.success) {
      return null
    }

    return result.data
  } catch (error) {
    return null
  }
}

// Función para autenticar al usuario
export async function authenticateUser(credentials: z.infer<typeof credentialsSchema>): Promise<User | null> {
  // En una aplicación real, aquí verificarías las credenciales contra una base de datos
  // Por ahora, usamos credenciales hardcodeadas para demostración
  if (credentials.username === "admin" && credentials.password === "password") {
    return {
      id: "admin-user-id",
      username: "admin",
      role: "admin",
    }
  }

  return null
}

// Función para establecer la cookie de autenticación
export function setAuthCookie(response: NextResponse, token: string): void {
  // Configurar la cookie con opciones de seguridad
  response.cookies.set({
    name: "auth_token",
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: 60 * 60 * 8, // 8 horas en segundos
    path: "/",
  })
}

// Función para obtener el usuario actual desde la cookie
export async function getCurrentUser(request: NextRequest): Promise<User | null> {
  const token = request.cookies.get("auth_token")?.value

  if (!token) {
    return null
  }

  return await verifyToken(token)
}

// Función para generar un token CSRF
export function generateCsrfToken(): string {
  return uuidv4()
}

// Función para establecer el token CSRF en una cookie
export function setCsrfCookie(): string {
  const csrfToken = generateCsrfToken()
  cookies().set({
    name: "csrf_token",
    value: csrfToken,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
  })
  return csrfToken
}

// Función para verificar el token CSRF
export function verifyCsrfToken(request: NextRequest): boolean {
  const cookieToken = request.cookies.get("csrf_token")?.value
  const headerToken = request.headers.get("X-CSRF-Token")

  if (!cookieToken || !headerToken) {
    return false
  }

  return cookieToken === headerToken
}

