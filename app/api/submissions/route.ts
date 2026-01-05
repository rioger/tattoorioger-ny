import { type NextRequest, NextResponse } from "next/server"
import { v4 as uuidv4 } from "uuid"
import { z } from "zod"
import { getCurrentUser } from "@/lib/auth"
import { logAuditEvent } from "@/lib/audit"

// Esquema de validación para las solicitudes
const submissionSchema = z.object({
  name: z.string().min(2, "El nombre debe tener al menos 2 caracteres"),
  email: z.string().email("Correo electrónico inválido"),
  phone: z.string().optional(),
  message: z.string().min(10, "El mensaje debe tener al menos 10 caracteres"),
})

// Esquema para actualizar el estado
const updateSchema = z.object({
  status: z.enum(["new", "contacted", "scheduled", "completed"]).optional(),
  archived: z.boolean().optional(),
})

// Función para obtener las solicitudes del localStorage (en el cliente) o de la memoria (en el servidor)
const getSubmissions = () => {
  // En el servidor, no tenemos acceso a localStorage, así que usamos una variable en memoria
  if (typeof window === "undefined") {
    return []
  }

  // En el cliente, obtenemos los datos del localStorage
  const storedSubmissions = localStorage.getItem("submissions")
  return storedSubmissions ? JSON.parse(storedSubmissions) : []
}

// Función para guardar las solicitudes en localStorage (en el cliente) o en memoria (en el servidor)
const saveSubmissions = (submissions: any[]) => {
  if (typeof window !== "undefined") {
    localStorage.setItem("submissions", JSON.stringify(submissions))
  }
}

// Simulación de base de datos en memoria para el servidor
let serverSubmissions: any[] = []

export async function GET(request: NextRequest) {
  // Obtener el usuario actual
  const user = await getCurrentUser(request)

  // Registrar acceso a las solicitudes
  if (user) {
    logAuditEvent(
      "admin_access",
      user,
      request,
      {
        resource: "submissions",
        action: "view_all",
      },
      undefined,
      "submission",
    )
  }

  // Intentamos obtener las solicitudes del localStorage (cliente) o usamos las del servidor
  const submissions = typeof window !== "undefined" ? getSubmissions() : serverSubmissions
  return NextResponse.json(submissions)
}

export async function POST(request: NextRequest) {
  try {
    // Verificar el token CSRF
    const csrfToken = request.headers.get("X-CSRF-Token")

    // En una aplicación real, verificaríamos el token CSRF aquí
    // if (!csrfToken || !verifyCsrfToken(request)) {
    //   return NextResponse.json({ error: "Token CSRF inválido" }, { status: 403 })
    // }  {
    //   return NextResponse.json({ error: "Token CSRF inválido" }, { status: 403 })
    // }

    // Parsear y validar el cuerpo de la solicitud
    const body = await request.json()
    const result = submissionSchema.safeParse(body)

    if (!result.success) {
      return NextResponse.json({ error: "Datos inválidos", details: result.error.format() }, { status: 400 })
    }

    const validatedData = result.data

    const newSubmission = {
      id: uuidv4(),
      name: validatedData.name,
      email: validatedData.email,
      phone: validatedData.phone || "",
      message: validatedData.message,
      status: "new",
      createdAt: new Date().toISOString(),
      archived: false,
    }

    // Obtenemos las solicitudes actuales
    const submissions = typeof window !== "undefined" ? getSubmissions() : serverSubmissions

    // Añadimos la nueva solicitud al principio del array
    const updatedSubmissions = [newSubmission, ...submissions]

    // Guardamos las solicitudes actualizadas
    if (typeof window !== "undefined") {
      saveSubmissions(updatedSubmissions)
    } else {
      serverSubmissions = updatedSubmissions
    }

    // Registrar la creación de una nueva solicitud
    logAuditEvent(
      "submission_create",
      null, // El usuario puede ser null si es un cliente
      request,
      {
        submissionId: newSubmission.id,
        name: newSubmission.name,
        email: newSubmission.email,
      },
      newSubmission.id,
      "submission",
    )

    return NextResponse.json(newSubmission, { status: 201 })
  } catch (error) {
    console.error("Error en POST /api/submissions:", error)
    return NextResponse.json({ error: "Error al procesar la solicitud" }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    // Obtener el usuario actual
    const user = await getCurrentUser(request)

    // Verificar el token CSRF
    const csrfToken = request.headers.get("X-CSRF-Token")

    // En una aplicación real, verificaríamos el token CSRF aquí
    // if (!csrfToken || !verifyCsrfToken(request)) {
    //   return NextResponse.json({ error: "Token CSRF inválido" }, { status: 403 })
    // }

    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ error: "ID no proporcionado" }, { status: 400 })
    }

    // Parsear y validar el cuerpo de la solicitud
    const body = await request.json()
    const result = updateSchema.safeParse(body)

    if (!result.success) {
      return NextResponse.json({ error: "Datos inválidos", details: result.error.format() }, { status: 400 })
    }

    const validatedData = result.data

    // Obtenemos las solicitudes actuales
    const submissions = typeof window !== "undefined" ? getSubmissions() : serverSubmissions

    const submissionIndex = submissions.findIndex((sub: any) => sub.id === id)

    if (submissionIndex === -1) {
      return NextResponse.json({ error: "Solicitud no encontrada" }, { status: 404 })
    }

    // Guardar el estado anterior para el registro de auditoría
    const previousState = { ...submissions[submissionIndex] }

    // Actualizamos la solicitud
    submissions[submissionIndex] = {
      ...submissions[submissionIndex],
      ...validatedData,
    }

    // Guardamos las solicitudes actualizadas
    if (typeof window !== "undefined") {
      saveSubmissions(submissions)
    } else {
      serverSubmissions = submissions
    }

    // Registrar la actualización de la solicitud
    if (validatedData.status !== undefined && validatedData.status !== previousState.status) {
      // Si se cambió el estado, registrar como cambio de estado
      logAuditEvent(
        "submission_status_change",
        user,
        request,
        {
          submissionId: id,
          previousStatus: previousState.status,
          newStatus: validatedData.status,
        },
        id,
        "submission",
      )
    } else if (validatedData.archived !== undefined && validatedData.archived !== previousState.archived) {
      // Si se archivó, registrar como archivo
      logAuditEvent(
        "submission_archive",
        user,
        request,
        {
          submissionId: id,
          archived: validatedData.archived,
        },
        id,
        "submission",
      )
    } else {
      // Otro tipo de actualización
      logAuditEvent(
        "submission_update",
        user,
        request,
        {
          submissionId: id,
          changes: validatedData,
        },
        id,
        "submission",
      )
    }

    return NextResponse.json(submissions[submissionIndex])
  } catch (error) {
    console.error("Error en PATCH /api/submissions:", error)
    return NextResponse.json({ error: "Error al actualizar la solicitud" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    // Obtener el usuario actual
    const user = await getCurrentUser(request)

    // Verificar el token CSRF
    const csrfToken = request.headers.get("X-CSRF-Token")

    // En una aplicación real, verificaríamos el token CSRF aquí
    // if (!csrfToken || !verifyCsrfToken(request)) {
    //   return NextResponse.json({ error: "Token CSRF inválido" }, { status: 403 })
    // }

    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ error: "ID no proporcionado" }, { status: 400 })
    }

    // Obtenemos las solicitudes actuales
    const submissions = typeof window !== "undefined" ? getSubmissions() : serverSubmissions

    const submissionIndex = submissions.findIndex((sub: any) => sub.id === id)

    if (submissionIndex === -1) {
      return NextResponse.json({ error: "Solicitud no encontrada" }, { status: 404 })
    }

    // Guardar información de la solicitud para el registro de auditoría
    const deletedSubmission = { ...submissions[submissionIndex] }

    // Filtramos la solicitud a eliminar
    const updatedSubmissions = submissions.filter((sub: any) => sub.id !== id)

    // Guardamos las solicitudes actualizadas
    if (typeof window !== "undefined") {
      saveSubmissions(updatedSubmissions)
    } else {
      serverSubmissions = updatedSubmissions
    }

    // Registrar la eliminación de la solicitud
    logAuditEvent(
      "submission_delete",
      user,
      request,
      {
        submissionId: id,
        submissionData: {
          name: deletedSubmission.name,
          email: deletedSubmission.email,
          status: deletedSubmission.status,
          createdAt: deletedSubmission.createdAt,
        },
      },
      id,
      "submission",
    )

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error en DELETE /api/submissions:", error)
    return NextResponse.json({ error: "Error al eliminar la solicitud" }, { status: 500 })
  }
}

