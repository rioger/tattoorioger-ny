"use client"

import { useState, useEffect, useCallback } from "react"
import { useToast } from "@/components/ui/use-toast"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Loader2, Trash, Archive } from "lucide-react"
import { formatDistanceToNow } from "date-fns"
import { es } from "date-fns/locale"

interface Submission {
  id: string
  name: string
  email: string
  phone: string
  message: string
  status: "new" | "contacted" | "scheduled" | "completed"
  createdAt: string
  archived: boolean
}

export default function SubmissionsPage() {
  const [submissions, setSubmissions] = useState<Submission[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const { toast } = useToast()

  const fetchSubmissions = useCallback(async () => {
    try {
      // Primero intentamos obtener los datos de la API
      const response = await fetch("/api/submissions")

      if (!response.ok) {
        throw new Error("Error al cargar las solicitudes")
      }

      const data = await response.json()

      // Si no hay datos de la API o hay un error, intentamos obtener los datos del localStorage
      if (!data || data.length === 0) {
        const storedSubmissions = localStorage.getItem("submissions")
        if (storedSubmissions) {
          setSubmissions(JSON.parse(storedSubmissions))
        } else {
          setSubmissions([])
        }
      } else {
        setSubmissions(data)
      }
    } catch (error) {
      // Si hay un error, intentamos obtener los datos del localStorage
      const storedSubmissions = localStorage.getItem("submissions")
      if (storedSubmissions) {
        setSubmissions(JSON.parse(storedSubmissions))
      } else {
        toast({
          title: "Error",
          description: "No se pudieron cargar las solicitudes",
          variant: "destructive",
        })
      }
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    fetchSubmissions()

    // Configurar polling para actualizaciones
    const interval = setInterval(fetchSubmissions, 30000) // cada 30 segundos

    return () => clearInterval(interval)
  }, [fetchSubmissions])

  const updateSubmissionStatus = async (id: string, status: string) => {
    try {
      // Primero intentamos actualizar los datos a través de la API
      const response = await fetch(`/api/submissions?id=${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status }),
      })

      if (!response.ok) {
        throw new Error("Error al actualizar el estado")
      }

      // Actualizamos el estado en el componente
      setSubmissions((prev) => prev.map((sub) => (sub.id === id ? { ...sub, status: status as any } : sub)))

      // También actualizamos los datos en localStorage como respaldo
      const storedSubmissions = localStorage.getItem("submissions")
      if (storedSubmissions) {
        const submissions = JSON.parse(storedSubmissions)
        const updatedSubmissions = submissions.map((sub: any) => (sub.id === id ? { ...sub, status: status } : sub))
        localStorage.setItem("submissions", JSON.stringify(updatedSubmissions))
      }

      toast({
        title: "Estado actualizado",
        description: "El estado de la solicitud ha sido actualizado",
      })
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo actualizar el estado",
        variant: "destructive",
      })
    }
  }

  const archiveSubmission = async (id: string) => {
    try {
      // Primero intentamos archivar los datos a través de la API
      const response = await fetch(`/api/submissions?id=${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ archived: true }),
      })

      if (!response.ok) {
        throw new Error("Error al archivar")
      }

      // Actualizamos el estado en el componente
      setSubmissions((prev) => prev.map((sub) => (sub.id === id ? { ...sub, archived: true } : sub)))

      // También actualizamos los datos en localStorage como respaldo
      const storedSubmissions = localStorage.getItem("submissions")
      if (storedSubmissions) {
        const submissions = JSON.parse(storedSubmissions)
        const updatedSubmissions = submissions.map((sub: any) => (sub.id === id ? { ...sub, archived: true } : sub))
        localStorage.setItem("submissions", JSON.stringify(updatedSubmissions))
      }

      toast({
        title: "Solicitud archivada",
        description: "La solicitud ha sido archivada",
      })
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo archivar la solicitud",
        variant: "destructive",
      })
    }
  }

  const deleteSubmission = async (id: string) => {
    try {
      // Primero intentamos eliminar los datos a través de la API
      const response = await fetch(`/api/submissions?id=${id}`, {
        method: "DELETE",
      })

      if (!response.ok) {
        throw new Error("Error al eliminar")
      }

      // Actualizamos el estado en el componente
      setSubmissions((prev) => prev.filter((sub) => sub.id !== id))

      // También actualizamos los datos en localStorage como respaldo
      const storedSubmissions = localStorage.getItem("submissions")
      if (storedSubmissions) {
        const submissions = JSON.parse(storedSubmissions)
        const updatedSubmissions = submissions.filter((sub: any) => sub.id !== id)
        localStorage.setItem("submissions", JSON.stringify(updatedSubmissions))
      }

      toast({
        title: "Solicitud eliminada",
        description: "La solicitud ha sido eliminada permanentemente",
      })
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo eliminar la solicitud",
        variant: "destructive",
      })
    }
  }

  const filteredSubmissions = submissions.filter((sub) => {
    if (statusFilter === "all") return !sub.archived
    if (statusFilter === "archived") return sub.archived
    return sub.status === statusFilter && !sub.archived
  })

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "new":
        return <Badge variant="default">Nuevo</Badge>
      case "contacted":
        return <Badge variant="secondary">Contactado</Badge>
      case "scheduled":
        return <Badge variant="outline">Agendado</Badge>
      case "completed":
        return <Badge variant="success">Completado</Badge>
      default:
        return <Badge variant="outline">{status}</Badge>
    }
  }

  return (
    <div className="container mx-auto py-6">
      <h1 className="text-2xl font-bold mb-6">Solicitudes de Clientes</h1>

      <div className="flex justify-between items-center mb-6">
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filtrar por estado" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            <SelectItem value="new">Nuevos</SelectItem>
            <SelectItem value="contacted">Contactados</SelectItem>
            <SelectItem value="scheduled">Agendados</SelectItem>
            <SelectItem value="completed">Completados</SelectItem>
            <SelectItem value="archived">Archivados</SelectItem>
          </SelectContent>
        </Select>

        <Button onClick={fetchSubmissions} variant="outline" size="sm">
          Actualizar
        </Button>
      </div>

      {loading ? (
        <div className="flex justify-center items-center h-64">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      ) : filteredSubmissions.length === 0 ? (
        <div className="text-center py-10 text-muted-foreground">
          No hay solicitudes {statusFilter !== "all" ? `con estado "${statusFilter}"` : ""} para mostrar
        </div>
      ) : (
        <div className="border border-border rounded-md">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nombre</TableHead>
                <TableHead>Contacto</TableHead>
                <TableHead>Mensaje</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Fecha</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredSubmissions.map((submission) => (
                <TableRow key={submission.id}>
                  <TableCell className="font-medium">{submission.name}</TableCell>
                  <TableCell>
                    <div>{submission.email}</div>
                    <div className="text-sm text-muted-foreground">{submission.phone}</div>
                  </TableCell>
                  <TableCell className="max-w-xs truncate">{submission.message}</TableCell>
                  <TableCell>
                    {!submission.archived ? (
                      <Select
                        defaultValue={submission.status}
                        onValueChange={(value) => updateSubmissionStatus(submission.id, value)}
                      >
                        <SelectTrigger className="w-[130px]">
                          <SelectValue>{getStatusBadge(submission.status)}</SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="new">Nuevo</SelectItem>
                          <SelectItem value="contacted">Contactado</SelectItem>
                          <SelectItem value="scheduled">Agendado</SelectItem>
                          <SelectItem value="completed">Completado</SelectItem>
                        </SelectContent>
                      </Select>
                    ) : (
                      <Badge variant="outline">Archivado</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    {formatDistanceToNow(new Date(submission.createdAt), {
                      addSuffix: true,
                      locale: es,
                    })}
                  </TableCell>
                  <TableCell className="text-right">
                    {!submission.archived ? (
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => archiveSubmission(submission.id)}
                          title="Archivar"
                        >
                          <Archive className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="destructive"
                          size="icon"
                          onClick={() => deleteSubmission(submission.id)}
                          title="Eliminar"
                        >
                          <Trash className="h-4 w-4" />
                        </Button>
                      </div>
                    ) : (
                      <Button
                        variant="destructive"
                        size="icon"
                        onClick={() => deleteSubmission(submission.id)}
                        title="Eliminar permanentemente"
                      >
                        <Trash className="h-4 w-4" />
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}

