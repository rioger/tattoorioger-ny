import type { NextRequest } from "next/server"
import type { User } from "./auth"

// Definir los tipos de acciones que queremos auditar
export type AuditAction =
  | "login_success"
  | "login_failure"
  | "logout"
  | "submission_create"
  | "submission_update"
  | "submission_status_change"
  | "submission_delete"
  | "submission_archive"
  | "admin_access"
  | "unauthorized_access_attempt"

// Estructura del registro de auditoría
export interface AuditLog {
  id: string
  timestamp: string
  action: AuditAction
  userId?: string
  username?: string
  ip?: string
  userAgent?: string
  resourceId?: string
  resourceType?: string
  details?: Record<string, any>
}

// En producción, esto debería escribirse en una base de datos o servicio de logs
const auditLogs: AuditLog[] = []

// Función para generar un ID único para cada log
function generateLogId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 9)
}

/**
 * Registra un evento de auditoría
 * @param action Tipo de acción realizada
 * @param user Usuario que realizó la acción (null si no está autenticado)
 * @param request Objeto de solicitud de Next.js (opcional)
 * @param details Detalles adicionales sobre la acción
 * @param resourceId ID del recurso afectado (opcional)
 * @param resourceType Tipo de recurso afectado (opcional)
 */
export function logAuditEvent(
  action: AuditAction,
  user: User | null,
  request?: NextRequest,
  details?: Record<string, any>,
  resourceId?: string,
  resourceType?: string,
): void {
  try {
    const log: AuditLog = {
      id: generateLogId(),
      timestamp: new Date().toISOString(),
      action,
      userId: user?.id,
      username: user?.username,
      ip: request?.ip || "unknown",
      userAgent: request?.headers.get("user-agent") || "unknown",
      resourceId,
      resourceType,
      details: sanitizeDetails(details),
    }

    // En desarrollo, imprimir en consola
    if (process.env.NODE_ENV === "development") {
      console.log("AUDIT LOG:", JSON.stringify(log, null, 2))
    }

    // En producción, esto debería guardarse en una base de datos
    auditLogs.push(log)

    // Si los logs crecen demasiado en memoria, eliminar los más antiguos
    if (auditLogs.length > 1000) {
      auditLogs.splice(0, 100) // Eliminar los 100 más antiguos
    }

    // Aquí se podría implementar lógica para detectar patrones sospechosos
    // Por ejemplo, múltiples intentos fallidos de inicio de sesión
    detectSuspiciousActivity(log)
  } catch (error) {
    // Asegurarse de que los errores en el registro no afecten la funcionalidad principal
    console.error("Error al registrar evento de auditoría:", error)
  }
}

// Sanitizar los detalles para evitar almacenar información sensible
function sanitizeDetails(details?: Record<string, any>): Record<string, any> | undefined {
  if (!details) return undefined

  const sanitized = { ...details }

  // Lista de campos sensibles que deben ser redactados
  const sensitiveFields = ["password", "token", "secret", "credit_card", "ssn"]

  // Recorrer recursivamente el objeto y redactar campos sensibles
  function redactSensitiveData(obj: Record<string, any>) {
    for (const key in obj) {
      if (typeof obj[key] === "object" && obj[key] !== null) {
        redactSensitiveData(obj[key])
      } else if (typeof obj[key] === "string" && sensitiveFields.some((field) => key.toLowerCase().includes(field))) {
        obj[key] = "[REDACTADO]"
      }
    }
  }

  redactSensitiveData(sanitized)
  return sanitized
}

// Función para detectar actividad sospechosa
function detectSuspiciousActivity(log: AuditLog): void {
  // Ejemplo: Detectar múltiples intentos fallidos de inicio de sesión
  if (log.action === "login_failure") {
    const recentFailures = auditLogs.filter(
      (l) =>
        l.action === "login_failure" &&
        l.ip === log.ip &&
        new Date(l.timestamp).getTime() > Date.now() - 10 * 60 * 1000, // últimos 10 minutos
    )

    if (recentFailures.length >= 5) {
      // Registrar un evento de actividad sospechosa
      const suspiciousLog: AuditLog = {
        id: generateLogId(),
        timestamp: new Date().toISOString(),
        action: "unauthorized_access_attempt",
        ip: log.ip,
        userAgent: log.userAgent,
        details: {
          reason: "multiple_login_failures",
          count: recentFailures.length,
          timeWindow: "10 minutes",
        },
      }

      auditLogs.push(suspiciousLog)

      // Aquí se podría implementar lógica para enviar alertas
      // Por ejemplo, enviar un correo electrónico al administrador
      console.warn("ALERTA DE SEGURIDAD: Múltiples intentos fallidos de inicio de sesión desde", log.ip)
    }
  }
}

// Función para obtener logs (en producción, esto consultaría una base de datos)
export function getAuditLogs(filters?: {
  userId?: string
  action?: AuditAction | AuditAction[]
  ip?: string
  resourceId?: string
  resourceType?: string
  startDate?: Date
  endDate?: Date
  limit?: number
  offset?: number
}): { logs: AuditLog[]; total: number } {
  let filteredLogs = [...auditLogs]

  if (filters?.userId) {
    filteredLogs = filteredLogs.filter((log) => log.userId === filters.userId)
  }

  if (filters?.action) {
    const actions = Array.isArray(filters.action) ? filters.action : [filters.action]
    filteredLogs = filteredLogs.filter((log) => actions.includes(log.action))
  }

  if (filters?.ip) {
    filteredLogs = filteredLogs.filter((log) => log.ip === filters.ip)
  }

  if (filters?.resourceId) {
    filteredLogs = filteredLogs.filter((log) => log.resourceId === filters.resourceId)
  }

  if (filters?.resourceType) {
    filteredLogs = filteredLogs.filter((log) => log.resourceType === filters.resourceType)
  }

  if (filters?.startDate) {
    filteredLogs = filteredLogs.filter((log) => new Date(log.timestamp) >= filters.startDate!)
  }

  if (filters?.endDate) {
    filteredLogs = filteredLogs.filter((log) => new Date(log.timestamp) <= filters.endDate!)
  }

  // Ordenar por fecha (más reciente primero)
  filteredLogs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())

  const total = filteredLogs.length

  // Aplicar paginación si se especifica
  if (filters?.limit !== undefined) {
    const offset = filters.offset || 0
    filteredLogs = filteredLogs.slice(offset, offset + filters.limit)
  }

  return { logs: filteredLogs, total }
}

// Función para exportar logs (útil para cumplimiento normativo)
export function exportAuditLogs(format: "json" | "csv" = "json"): string {
  if (format === "json") {
    return JSON.stringify(auditLogs, null, 2)
  } else if (format === "csv") {
    // Cabecera CSV
    let csv = "id,timestamp,action,userId,username,ip,userAgent,resourceId,resourceType,details\n"

    // Filas de datos
    auditLogs.forEach((log) => {
      csv += `${log.id},${log.timestamp},${log.action},${log.userId || ""},${log.username || ""},${log.ip || ""},${(log.userAgent || "").replace(/,/g, ";")},${log.resourceId || ""},${log.resourceType || ""},"${JSON.stringify(log.details || {}).replace(/"/g, '""')}"\n`
    })

    return csv
  }

  throw new Error("Formato de exportación no soportado")
}

