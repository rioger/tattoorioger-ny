"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { AlertCircle } from "lucide-react"
import { v4 as uuidv4 } from "uuid"
import { z } from "zod"

// Esquema de validación para el formulario
const loginSchema = z.object({
  username: z.string().min(1, "El nombre de usuario es requerido"),
  password: z.string().min(1, "La contraseña es requerida"),
})

export default function LoginPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  // Obtener la URL de redirección si existe
  const from = searchParams.get("from") || "/admin"

  // Añadir datos de ejemplo al cargar la página
  useEffect(() => {
    // Verificar si ya hay datos en localStorage
    const storedSubmissions = localStorage.getItem("submissions")

    // Si no hay datos, añadir algunos ejemplos
    if (!storedSubmissions || JSON.parse(storedSubmissions).length === 0) {
      const exampleSubmissions = [
        {
          id: uuidv4(),
          name: "Juan Pérez",
          email: "juan@example.com",
          phone: "123456789",
          message: "Me gustaría un tatuaje de un dragón en el brazo.",
          status: "new",
          createdAt: new Date().toISOString(),
          archived: false,
        },
        {
          id: uuidv4(),
          name: "María García",
          email: "maria@example.com",
          phone: "987654321",
          message: "Estoy interesada en un tatuaje minimalista en la muñeca.",
          status: "contacted",
          createdAt: new Date(Date.now() - 86400000).toISOString(), // 1 día atrás
          archived: false,
        },
        {
          id: uuidv4(),
          name: "Carlos Rodríguez",
          email: "carlos@example.com",
          phone: "555666777",
          message: "Quiero un tatuaje tribal en la espalda. ¿Podrían enviarme algunos diseños?",
          status: "scheduled",
          createdAt: new Date(Date.now() - 172800000).toISOString(), // 2 días atrás
          archived: false,
        },
      ]

      localStorage.setItem("submissions", JSON.stringify(exampleSubmissions))
    }
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setIsLoading(true)

    try {
      // Validar los datos del formulario
      const result = loginSchema.safeParse({ username, password })

      if (!result.success) {
        setError(result.error.errors[0].message)
        setIsLoading(false)
        return
      }

      // Enviar solicitud de inicio de sesión
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ username, password }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Error al iniciar sesión")
      }

      // Guardar el token CSRF en localStorage para usarlo en futuras solicitudes
      if (data.csrfToken) {
        localStorage.setItem("csrfToken", data.csrfToken)
      }

      // Redirigir al usuario
      router.push(from)
    } catch (error) {
      console.error("Error de inicio de sesión:", error)
      setError(error instanceof Error ? error.message : "Error al iniciar sesión")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-background">
      <Card className="w-[350px]">
        <CardHeader>
          <CardTitle>Admin Login</CardTitle>
          <CardDescription>Ingresa tus credenciales para acceder al panel de administración</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit}>
            {error && (
              <Alert variant="destructive" className="mb-4">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <div className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="username">Usuario</Label>
                <Input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  autoComplete="username"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="password">Contraseña</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                />
              </div>
            </div>
            <Button className="w-full mt-4" type="submit" disabled={isLoading}>
              {isLoading ? "Iniciando sesión..." : "Iniciar sesión"}
            </Button>
          </form>
        </CardContent>
        <CardFooter className="flex justify-center text-sm text-muted-foreground">
          <p>Usuario: admin | Contraseña: password</p>
        </CardFooter>
      </Card>
    </div>
  )
}

