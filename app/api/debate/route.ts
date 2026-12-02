import { isProfileId, PROFILES } from "@/lib/profiles"
import { runDebate, SEATS, type DebateRequest } from "@/lib/orchestrator"
import { ProviderError } from "@/lib/providers"

/**
 * POST /api/debate
 * Body: { "pregunta": string, "perfiles"?: { "ollama": perfil, "openai": perfil }, "rondas"?: 1-5 }
 * Pensado para ejecutarse en local: el servidor llama a Ollama en OLLAMA_HOST.
 */
export async function POST(request: Request) {
  let raw: unknown
  try {
    raw = await request.json()
  } catch {
    return bad(["El body debe ser JSON válido."])
  }
  if (!isObject(raw)) return bad(["El body debe ser un objeto JSON."])
  const body = raw as {
    pregunta?: unknown
    perfiles?: unknown
    rondas?: unknown
  }

  const errores: string[] = []
  const pregunta = typeof body.pregunta === "string" ? body.pregunta.trim() : ""
  if (!pregunta)
    errores.push("«pregunta» es obligatoria y no puede estar vacía.")
  else if (pregunta.length > 500)
    errores.push("«pregunta» no puede superar 500 caracteres.")

  if (body.perfiles !== undefined && !isObject(body.perfiles))
    errores.push("«perfiles» debe ser un objeto { ollama, openai }.")
  const perfiles: Record<string, unknown> = {
    ollama: "analista",
    openai: "extremista",
    ...(isObject(body.perfiles) ? body.perfiles : {}),
  }
  for (const seat of SEATS) {
    if (!isProfileId(perfiles[seat]))
      errores.push(
        `Perfil desconocido para «${seat}»: ${JSON.stringify(perfiles[seat])}. Válidos: ${Object.keys(PROFILES).join(", ")}.`
      )
  }

  const rondas = body.rondas ?? 2
  if (
    typeof rondas !== "number" ||
    !Number.isInteger(rondas) ||
    rondas < 1 ||
    rondas > 5
  )
    errores.push("«rondas» debe ser un entero entre 1 y 5.")

  if (errores.length) return bad(errores)

  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey)
    return Response.json(
      { error: "Falta OPENAI_API_KEY en el entorno del servidor." },
      { status: 500 }
    )

  const req = { pregunta, perfiles, rondas } as DebateRequest
  const inicio = Date.now()
  try {
    const { turnos, sintesis } = await runDebate(req, apiKey, request.signal)
    return Response.json({
      pregunta,
      perfiles,
      rondas,
      duracion_ms: Date.now() - inicio,
      turnos,
      sintesis,
    })
  } catch (err) {
    if (err instanceof ProviderError)
      return Response.json(
        {
          error: err.message,
          proveedor: err.provider,
          tipo: err.kind,
          ...(err.upstreamStatus
            ? { estado_proveedor: err.upstreamStatus }
            : {}),
        },
        { status: err.kind === "timeout" ? 504 : 502 }
      )
    if (request.signal.aborted)
      return Response.json({ error: "Petición cancelada." }, { status: 499 })
    console.error(err)
    return Response.json(
      { error: "Error interno inesperado." },
      { status: 500 }
    )
  }
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v)
}

function bad(errores: string[]) {
  return Response.json(
    { error: "Petición inválida.", errores },
    { status: 400 }
  )
}
