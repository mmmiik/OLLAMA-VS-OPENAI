import { parseIntervencion } from "@/lib/expresiones"
import {
  buildTurnMessages,
  MAX_QUESTION,
  ROUNDS,
  SEATS,
  type Perfiles,
  type Turno,
  type TurnosEvent,
} from "@/lib/mesa"
import {
  isPersonalityId,
  PERSONALITIES,
  PERSONALITY_IDS,
} from "@/lib/personalities"
import {
  chatCompletion,
  MISTRAL_MODEL,
  OPENAI_MODEL,
  ProviderError,
} from "@/lib/providers"

/** 6 llamadas de ~5 s; margen de sobra para el plan gratuito de Vercel. */
export const maxDuration = 60

const VERSION = {
  openai: OPENAI_MODEL,
  mistral: MISTRAL_MODEL,
}

/**
 * POST /api/turnos
 * Body: { "pregunta": string, "perfiles": { "openai": id, "mistral": id } }
 * Respuesta: NDJSON, una línea por evento (ver TurnosEvent en lib/mesa.ts).
 * Los errores de validación se devuelven como JSON 400 antes de llamar a ningún modelo.
 */
export async function POST(request: Request) {
  let raw: unknown
  try {
    raw = await request.json()
  } catch {
    return bad(["El body debe ser JSON válido."])
  }
  if (!isObject(raw)) return bad(["El body debe ser un objeto JSON."])

  const errores: string[] = []
  const pregunta = typeof raw.pregunta === "string" ? raw.pregunta.trim() : ""
  if (!pregunta)
    errores.push("«pregunta» es obligatoria y no puede estar vacía.")
  else if (pregunta.length > MAX_QUESTION)
    errores.push(`«pregunta» no puede superar ${MAX_QUESTION} caracteres.`)

  const perfiles = isObject(raw.perfiles) ? raw.perfiles : {}
  if (!isObject(raw.perfiles))
    errores.push("«perfiles» debe ser un objeto { openai, mistral }.")
  else
    for (const seat of SEATS)
      if (!isPersonalityId(perfiles[seat]))
        errores.push(
          `Personalidad desconocida para «${seat}»: ${JSON.stringify(perfiles[seat] ?? null)}. Válidas: ${PERSONALITY_IDS.join(", ")}.`
        )

  if (errores.length) return bad(errores)

  const keys = {
    openai: process.env.OPENAI_API_KEY,
    mistral: process.env.MISTRAL_API_KEY,
  }
  const missing = SEATS.filter((s) => !keys[s]).map(
    (s) => `${s.toUpperCase()}_API_KEY`
  )
  if (missing.length)
    return Response.json(
      {
        error: `Falta ${missing.join(" y ")} en las variables de entorno del servidor.`,
      },
      { status: 500 }
    )

  const valid = perfiles as Perfiles
  const abort = new AbortController()
  request.signal.addEventListener("abort", () => abort.abort())
  const encoder = new TextEncoder()

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (e: TurnosEvent) =>
        controller.enqueue(encoder.encode(JSON.stringify(e) + "\n"))
      const turnos: Turno[] = []
      try {
        for (let ronda = 1; ronda <= ROUNDS; ronda++) {
          for (const seat of SEATS) {
            const respuesta = await chatCompletion(
              seat,
              keys[seat]!,
              PERSONALITIES[valid[seat]].instrucciones,
              buildTurnMessages(pregunta, valid, turnos, seat, ronda),
              abort.signal,
              { json: true }
            )
            // El modelo genera texto y expresion; se valida aquí, en el
            // servidor: si la expresión falta o no está en el catálogo se
            // usa "idle" y el texto se conserva.
            const { texto, titulo, expresion, expresion_recibida } =
              parseIntervencion(respuesta)
            // Quién habla y con qué personalidad lo decide el servidor a
            // partir de la configuración, nunca la respuesta del modelo.
            const turno: Turno = {
              n: turnos.length + 1,
              ronda,
              modelo: seat,
              personalidad: valid[seat],
              texto,
              expresion,
              ...(expresion_recibida !== undefined && { expresion_recibida }),
              ...(titulo && { titulo }),
              version: VERSION[seat],
            }
            turnos.push(turno)
            send({ tipo: "turno", turno })
          }
        }
        send({ tipo: "fin" })
      } catch (err) {
        if (abort.signal.aborted) return
        if (err instanceof ProviderError)
          send({
            tipo: "error",
            error: err.message,
            proveedor: err.provider,
            tipo_error: err.kind,
          })
        else {
          console.error(err)
          send({ tipo: "error", error: "Error interno inesperado." })
        }
      } finally {
        try {
          controller.close()
        } catch {
          // El cliente ya cerró la conexión.
        }
      }
    },
    cancel() {
      abort.abort()
    },
  })

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-cache",
    },
  })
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
