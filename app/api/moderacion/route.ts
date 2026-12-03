import { parseModeracion } from "@/lib/synthesis"

/** Una conclusión normal ocupa 1–3 KB; esto solo frena envíos absurdos. */
const MAX_RESPUESTA = 20_000

/**
 * POST /api/moderacion
 * Body: { "respuesta": string }  — texto crudo que devolvió DeepSeek en Ollama.
 *
 * A DeepSeek lo llama el navegador (Vercel no puede llegar al Ollama del
 * usuario), así que su respuesta pasa por aquí para validarse en el servidor,
 * igual que los turnos de OpenAI y Mistral en /api/turnos:
 * - síntesis: acuerdos, desacuerdos y cuestión abierta;
 * - expresión: si falta o no está en el catálogo se usa "idle" y se devuelve
 *   lo recibido en `expresion_recibida`. El resto del contenido se conserva.
 *
 * Respuesta 200: { acuerdos, desacuerdos, cuestion_abierta, expresion, expresion_recibida? }
 * 400: body inválido · 422: la respuesta de DeepSeek no contiene un JSON legible.
 */
export async function POST(request: Request) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return Response.json(
      { error: "El body debe ser JSON válido." },
      { status: 400 }
    )
  }

  const respuesta =
    typeof body === "object" && body !== null && "respuesta" in body
      ? (body as { respuesta: unknown }).respuesta
      : undefined
  if (typeof respuesta !== "string" || !respuesta.trim())
    return Response.json(
      { error: "«respuesta» es obligatoria y debe ser un texto." },
      { status: 400 }
    )
  if (respuesta.length > MAX_RESPUESTA)
    return Response.json(
      { error: `«respuesta» no puede superar ${MAX_RESPUESTA} caracteres.` },
      { status: 400 }
    )

  try {
    return Response.json(parseModeracion(respuesta))
  } catch (err) {
    return Response.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "No se pudo leer la conclusión de DeepSeek.",
      },
      { status: 422 }
    )
  }
}
