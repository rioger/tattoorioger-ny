"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useRouter, usePathname } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { LayoutDashboard, MessageSquare, Users, Calendar, Settings, LogOut, FileText } from "lucide-react"

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const router = useRouter()
  const pathname = usePathname()
  const [isLoading, setIsLoading] = useState(true)

  const isLoginPage = pathname === "/admin/login"

  useEffect(() => {
    // Solo verificamos si estamos en la página de login
    if (isLoginPage) {
      setIsLoading(false)
      return
    }

    // El middleware se encargará de la redirección si no hay autenticación
    setIsLoading(false)
  }, [isLoginPage])

  // Si estamos en la página de login, simplemente renderizamos el contenido
  if (isLoginPage) {
    return children
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    )
  }

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        headers: {
          "X-CSRF-Token": localStorage.getItem("csrfToken") || "",
        },
      })

      // Limpiar el token CSRF del localStorage
      localStorage.removeItem("csrfToken")

      // Redirigir al login
      router.push("/admin/login")
    } catch (error) {
      console.error("Error al cerrar sesión:", error)
    }
  }

  return (
    <div className="flex min-h-screen bg-background">
      {/* Sidebar */}
      <div className="w-64 bg-card border-r border-border">
        <div className="p-4 border-b border-border">
          <h2 className="text-xl font-bold text-foreground">Admin Panel</h2>
        </div>
        <nav className="p-4">
          <ul className="space-y-2">
            <li>
              <Link href="/admin" className="flex items-center p-2 rounded-md hover:bg-accent text-foreground">
                <LayoutDashboard className="mr-2 h-5 w-5" />
                Dashboard
              </Link>
            </li>
            <li>
              <Link
                href="/admin/submissions"
                className="flex items-center p-2 rounded-md hover:bg-accent text-foreground"
              >
                <MessageSquare className="mr-2 h-5 w-5" />
                Solicitudes
              </Link>
            </li>
            <li>
              <Link
                href="/admin/audit-logs"
                className="flex items-center p-2 rounded-md hover:bg-accent text-foreground"
              >
                <FileText className="mr-2 h-5 w-5" />
                Registros de Auditoría
              </Link>
            </li>
            <li>
              <Link href="#" className="flex items-center p-2 rounded-md hover:bg-accent text-muted-foreground">
                <Users className="mr-2 h-5 w-5" />
                Clientes
              </Link>
            </li>
            <li>
              <Link href="#" className="flex items-center p-2 rounded-md hover:bg-accent text-muted-foreground">
                <Calendar className="mr-2 h-5 w-5" />
                Calendario
              </Link>
            </li>
            <li>
              <Link href="#" className="flex items-center p-2 rounded-md hover:bg-accent text-muted-foreground">
                <Settings className="mr-2 h-5 w-5" />
                Configuración
              </Link>
            </li>
          </ul>
        </nav>
        <div className="absolute bottom-0 w-64 p-4 border-t border-border">
          <Button variant="outline" className="w-full flex items-center justify-center" onClick={handleLogout}>
            <LogOut className="mr-2 h-4 w-4" />
            Cerrar sesión
          </Button>
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 bg-background">{children}</div>
    </div>
  )
}

