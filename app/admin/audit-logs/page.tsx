"use client"

import { useState, useEffect, useCallback } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Loader2, Download, Search, RefreshCw } from "lucide-react"
import { format } from "date-fns"
import { es } from "date-fns/locale"
import { type AuditAction, type AuditLog, getAuditLogs, exportAuditLogs } from "@/lib/audit"

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [totalLogs, setTotalLogs] = useState(0)
  const [loading, setLoading] = useState(true)
  const [actionFilter, setActionFilter] = useState<string>("all")
  const [searchTerm, setSearchTerm] = useState("")
  const [page, setPage] = useState(1)
  const [limit] = useState(20)

  const fetchLogs = useCallback(() => {
    setLoading(true)

    try {
      // Preparar filtros
      const filters: any = {
        limit,
        offset: (page - 1) * limit,
      }

      // Filtrar por acción si no es "all"
      if (actionFilter !== "all") {
        filters.action = actionFilter as AuditAction
      }

      // Aplicar término de búsqueda si existe
      if (searchTerm) {
        // En una implementación real, esto se haría en el servidor
        // Aquí simulamos una búsqueda simple
      }

      // Obtener logs
      const { logs: fetchedLogs, total } = getAuditLogs(filters)

      setLogs(fetchedLogs)
      setTotalLogs(total)
    } catch (error) {
      console.error("Error al cargar los logs de auditoría:", error)
    } finally {
      setLoading(false)
    }
  }, [page, actionFilter, searchTerm, limit])

  useEffect(() => {
    fetchLogs()
  }, [fetchLogs])

  const handleExport = (format: "json" | "csv") => {
    try {
      const exportData = exportAuditLogs(format)

      // Crear un blob con los datos
      const blob = new Blob([exportData], {
        type: format === "json" ? "application/json" : "text/csv",
      })

      // Crear URL para el blob
      const url = URL.createObjectURL(blob)

      // Crear un enlace temporal y hacer clic en él
      const a = document.createElement("a")
      a.href = url
      a.download = `audit-logs-${format === "json" ? "json" : "csv"}-${Date.now()}.${format}`
      document.body.appendChild(a)
      a.click()

      // Limpiar
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch (error) {
      console.error("Error al exportar logs:", error)
    }
  }

  const formatTimestamp = (timestamp: string) => {
    try {
      return format(new Date(timestamp), "dd/MM/yyyy HH:mm:ss", { locale: es })
    } catch (error) {
      return timestamp
    }
  }

  const getActionLabel = (action: AuditAction) => {
    const actionLabels: Record<AuditAction, string> = {
      login_success: "Inicio de sesión exitoso",
      login_failure: "Inicio de sesión fallido",
      logout: "Cierre de sesión",
      submission_create: "Creación de solicitud",
      submission_update: "Actualización de solicitud",
      submission_status_change: "Cambio de estado de solicitud",
      submission_delete: "Eliminación de solicitud",
      submission_archive: "Archivo de solicitud",
      admin_access: "Acceso a administración",
      unauthorized_access_attempt: "Intento de acceso no autorizado",
    }

    return actionLabels[action] || action
  }

  return (
    <div className="container mx-auto py-6">
      <h1 className="text-2xl font-bold mb-6">Registros de Auditoría</h1>

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div className="flex flex-col md:flex-row gap-4 w-full md:w-auto">
          <div className="flex items-center gap-2">
            <Select value={actionFilter} onValueChange={setActionFilter}>
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="Filtrar por acción" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas las acciones</SelectItem>
                <SelectItem value="login_success">Inicios de sesión exitosos</SelectItem>
                <SelectItem value="login_failure">Inicios de sesión fallidos</SelectItem>
                <SelectItem value="logout">Cierres de sesión</SelectItem>
                <SelectItem value="submission_create">Creación de solicitudes</SelectItem>
                <SelectItem value="submission_update">Actualización de solicitudes</SelectItem>
                <SelectItem value="submission_delete">Eliminación de solicitudes</SelectItem>
                <SelectItem value="unauthorized_access_attempt">Intentos no autorizados</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto">
            <div className="relative w-full md:w-[300px]">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8"
              />
            </div>
          </div>
        </div>

        <div className="flex gap-2 w-full md:w-auto">
          <Button variant="outline" size="sm" onClick={fetchLogs}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Actualizar
          </Button>
          <Button variant="outline" size="sm" onClick={() => handleExport("json")}>
            <Download className="h-4 w-4 mr-2" />
            JSON
          </Button>
          <Button variant="outline" size="sm" onClick={() => handleExport("csv")}>
            <Download className="h-4 w-4 mr-2" />
            CSV
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Registros de Auditoría</CardTitle>
          <CardDescription>
            Mostrando {logs.length} de {totalLogs} registros
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center items-center h-64">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          ) : logs.length === 0 ? (
            <div className="text-center py-10 text-muted-foreground">No hay registros de auditoría para mostrar</div>
          ) : (
            <div className="border border-border rounded-md">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Fecha y Hora</TableHead>
                    <TableHead>Acción</TableHead>
                    <TableHead>Usuario</TableHead>
                    <TableHead>IP</TableHead>
                    <TableHead>Detalles</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {logs.map((log) => (
                    <TableRow key={log.id}>
                      <TableCell className="font-mono text-xs">{formatTimestamp(log.timestamp)}</TableCell>
                      <TableCell>{getActionLabel(log.action)}</TableCell>
                      <TableCell>{log.username || "No autenticado"}</TableCell>
                      <TableCell className="font-mono text-xs">{log.ip}</TableCell>
                      <TableCell className="max-w-xs truncate">
                        {log.details ? (
                          <pre className="text-xs overflow-hidden text-ellipsis">
                            {JSON.stringify(log.details, null, 2)}
                          </pre>
                        ) : (
                          <span className="text-muted-foreground">Sin detalles</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}

          {/* Paginación */}
          {totalLogs > limit && (
            <div className="flex justify-between items-center mt-4">
              <div className="text-sm text-muted-foreground">
                Página {page} de {Math.ceil(totalLogs / limit)}
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                >
                  Anterior
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => p + 1)}
                  disabled={page >= Math.ceil(totalLogs / limit)}
                >
                  Siguiente
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

