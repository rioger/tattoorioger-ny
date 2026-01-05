"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { MessageSquare, Users, Calendar, ArrowRight } from "lucide-react"
import Link from "next/link"

export default function AdminPage() {
  const router = useRouter()
  const [submissionCount, setSubmissionCount] = useState({
    total: 0,
    new: 0,
  })
  const [loading, setIsLoading] = useState(true)
  const [isAuthenticated, setIsAuthenticated] = useState(false)

  useEffect(() => {
    // Verificar si el usuario está autenticado
    const isLoggedIn = localStorage.getItem("isLoggedIn") === "true"
    setIsAuthenticated(isLoggedIn)

    if (!isLoggedIn) {
      router.push("/admin/login")
      return
    }

    const fetchSubmissions = async () => {
      try {
        // Intentamos obtener los datos de la API
        const response = await fetch("/api/submissions")

        if (!response.ok) {
          throw new Error("Error al cargar las solicitudes")
        }

        const data = await response.json()

        // Si no hay datos de la API, intentamos obtener los datos del localStorage
        if (!data || data.length === 0) {
          const storedSubmissions = localStorage.getItem("submissions")
          if (storedSubmissions) {
            const submissions = JSON.parse(storedSubmissions)
            setSubmissionCount({
              total: submissions.length,
              new: submissions.filter((s: any) => s.status === "new" && !s.archived).length,
            })
          }
        } else {
          setSubmissionCount({
            total: data.length,
            new: data.filter((s: any) => s.status === "new" && !s.archived).length,
          })
        }
      } catch (error) {
        // Si hay un error, intentamos obtener los datos del localStorage
        const storedSubmissions = localStorage.getItem("submissions")
        if (storedSubmissions) {
          const submissions = JSON.parse(storedSubmissions)
          setSubmissionCount({
            total: submissions.length,
            new: submissions.filter((s: any) => s.status === "new" && !s.archived).length,
          })
        }
      } finally {
        setIsLoading(false)
      }
    }

    fetchSubmissions()
  }, [router])

  if (!isAuthenticated) {
    return null // No renderizar nada, el useEffect redirigirá
  }

  return (
    <div className="flex-1 space-y-4 p-8 pt-6">
      <div className="flex items-center justify-between space-y-2">
        <h2 className="text-3xl font-bold tracking-tight">Dashboard</h2>
      </div>
      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Vista general</TabsTrigger>
          <TabsTrigger value="analytics" disabled>
            Analíticas
          </TabsTrigger>
          <TabsTrigger value="reports" disabled>
            Reportes
          </TabsTrigger>
        </TabsList>
        <TabsContent value="overview" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Solicitudes de clientes</CardTitle>
                <MessageSquare className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{loading ? "..." : submissionCount.total}</div>
                <p className="text-xs text-muted-foreground">
                  {loading ? "Cargando..." : `${submissionCount.new} nuevas sin revisar`}
                </p>
                <Button variant="link" className="px-0 mt-2" asChild>
                  <Link href="/admin/submissions">
                    Ver solicitudes <ArrowRight className="ml-1 h-4 w-4" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Clientes registrados</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">+0</div>
                <p className="text-xs text-muted-foreground">Próximamente</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Citas programadas</CardTitle>
                <Calendar className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">+0</div>
                <p className="text-xs text-muted-foreground">Próximamente</p>
              </CardContent>
            </Card>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
            <Card className="col-span-4">
              <CardHeader>
                <CardTitle>Resumen</CardTitle>
              </CardHeader>
              <CardContent className="pl-2">
                <p>El panel de administración está en desarrollo. Actualmente puedes:</p>
                <ul className="list-disc pl-6 mt-2 space-y-2">
                  <li>Ver y gestionar las solicitudes de clientes desde el formulario de contacto</li>
                  <li>Cambiar el estado de las solicitudes (nuevo, contactado, agendado, completado)</li>
                  <li>Archivar o eliminar solicitudes</li>
                </ul>
              </CardContent>
            </Card>
            <Card className="col-span-3">
              <CardHeader>
                <CardTitle>Accesos rápidos</CardTitle>
                <CardDescription>Accede rápidamente a las funciones principales</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <Button className="w-full justify-start" variant="outline" asChild>
                    <Link href="/admin/submissions">
                      <MessageSquare className="mr-2 h-4 w-4" />
                      Gestionar solicitudes
                    </Link>
                  </Button>
                  <Button className="w-full justify-start" variant="outline" disabled>
                    <Calendar className="mr-2 h-4 w-4" />
                    Ver calendario (próximamente)
                  </Button>
                  <Button className="w-full justify-start" variant="outline" disabled>
                    <Users className="mr-2 h-4 w-4" />
                    Gestionar clientes (próximamente)
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}

