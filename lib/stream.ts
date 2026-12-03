import type { Perfiles, Turno, TurnosEvent } from "@/lib/mesa"
import {
  buildModeratorMessages,
  MODERATOR_PROMPT,
  type Moderacion,
} from "@/lib/synthesis"

// Next.js solo inlinea en el bundle del navegador las variables NEXT_PUBLIC_
// escritas literalmente (process.env.NEXT_PUBLIC_X). Se congelan en `next build`.
export const OLLAMA_URL =
  process.env.NEXT_PUBLIC_OLLAMA_URL ?? "http://localhost:11434"
export const OLLAMA_MODEL =
  process.env.NEXT_PUBLIC_OLLAMA_MODEL ?? "deepseek-r1:8b"

/** Margen para la primera llamada tras arrancar Ollama, que carga el modelo. */
const MODERATOR_TIMEOUT_MS = 180_000

/**
 * Pide el debate a /api/turnos (OpenAI y Mistral se ejecutan en el servidor,
 * con las API keys) y devuelve cada turno en cuanto llega.
 */
export async function* streamTurns(
  pregunta: string,
  perfiles: Perfiles,
  signal: AbortSignal
): AsyncGenerator<Turno> {
  let res: Response
  try {
    res = await fetch("/api/turnos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pregunta, perfiles }),
      signal,
    })
  } catch (err) {
    if (signal.aborted) throw err
    throw new Error("No se pudo conectar con el servidor. Revisa tu conexión.")
  }

  if (!res.ok || !res.body) {
    const detail = await res.json().catch(() => null)
    const extra = Array.isArray(detail?.errores)
      ? ` ${detail.errores.join(" ")}`
      : ""
    throw new Error(`${detail?.error ?? `Error ${res.status}`}${extra}`)
  }

  let finished = false
  for await (const line of readLines(res.body)) {
    if (!line.trim()) continue
    const event = JSON.parse(line) as TurnosEvent
    if (event.tipo === "turno") yield event.turno
    else if (event.tipo === "fin") finished = true
    else throw new Error(event.error)
  }
  if (!finished)
    throw new Error("La conexión se cortó antes de terminar el debate.")
}

/**
 * DeepSeek modera: el NAVEGADOR llama al Ollama de este ordenador (un servidor
 * en Vercel no puede llegar a su localhost) y devuelve la síntesis.
 */
/** Intentos de moderación si DeepSeek devuelve algo que no se puede leer. */
const MODERATION_ATTEMPTS = 2

export async function moderate(
  pregunta: string,
  perfiles: Perfiles,
  turnos: Turno[],
  signal: AbortSignal
): Promise<Moderacion> {
  // DeepSeek 8B a veces se sale del formato JSON: se le vuelve a pedir una vez
  // antes de mostrar el error. Los fallos de conexión no se reintentan.
  for (let intento = 1; ; intento++) {
    try {
      return await moderateOnce(pregunta, perfiles, turnos, signal)
    } catch (err) {
      if (!(err instanceof ConclusionIlegible) || intento >= MODERATION_ATTEMPTS)
        throw err
    }
  }
}

/** La respuesta de DeepSeek llegó, pero no se pudo leer (422). */
class ConclusionIlegible extends Error {}

async function moderateOnce(
  pregunta: string,
  perfiles: Perfiles,
  turnos: Turno[],
  signal: AbortSignal
): Promise<Moderacion> {
  let res: Response
  try {
    res = await fetch(`${OLLAMA_URL}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        messages: [
          { role: "system", content: MODERATOR_PROMPT },
          ...buildModeratorMessages(pregunta, perfiles, turnos),
          // Ollama ignora `think: false` con deepseek-r1 y el modelo puede
          // razonar minutos. Empezamos su respuesta con un bloque de
          // razonamiento vacío para que conteste directamente (10-30 s).
          // No se combina con `format`: esa mezcla falla en Ollama.
          { role: "assistant", content: "<think>\n\n</think>\n\n" },
        ],
        stream: false,
        think: false,
        options: { temperature: 0.2, num_predict: 1500 },
      }),
      signal: AbortSignal.any([
        signal,
        AbortSignal.timeout(MODERATOR_TIMEOUT_MS),
      ]),
    })
  } catch (err) {
    if (signal.aborted) throw err
    if (err instanceof DOMException && err.name === "TimeoutError")
      throw new Error(
        `DeepSeek no terminó en ${MODERATOR_TIMEOUT_MS / 1000} s. La primera vez tras arrancar Ollama tarda más porque carga el modelo: vuelve a intentarlo.`
      )
    throw new Error(
      `No se pudo conectar con Ollama en ${OLLAMA_URL}. Revisa que Ollama esté arrancado en este ordenador (ollama serve), que el modelo ${OLLAMA_MODEL} esté descargado (ollama pull ${OLLAMA_MODEL}) y que OLLAMA_ORIGINS incluya ${window.location.origin}.`
    )
  }

  if (!res.ok) {
    const detail = await res.json().catch(() => null)
    throw new Error(
      `Ollama respondió ${res.status}: ${detail?.error ?? "error desconocido"}`
    )
  }
  const data = (await res.json()) as {
    message?: { content?: string }
    done_reason?: string
  }
  const text = data.message?.content ?? ""
  if (!text.trim())
    throw new Error(
      data.done_reason === "length"
        ? "DeepSeek agotó el límite de tokens antes de terminar la conclusión. Vuelve a intentarlo."
        : "DeepSeek devolvió una respuesta vacía."
    )
  return validateModeration(text, signal)
}

/** Valida en el servidor (POST /api/moderacion) la respuesta cruda de DeepSeek. */
async function validateModeration(
  respuesta: string,
  signal: AbortSignal
): Promise<Moderacion> {
  let res: Response
  try {
    res = await fetch("/api/moderacion", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ respuesta }),
      signal,
    })
  } catch (err) {
    if (signal.aborted) throw err
    throw new Error(
      "No se pudo conectar con el servidor para validar la conclusión."
    )
  }
  const data = await res.json().catch(() => null)
  if (res.status === 422)
    throw new ConclusionIlegible(data?.error ?? "La conclusión de DeepSeek no se pudo leer.")
  if (!res.ok)
    throw new Error(data?.error ?? `Error ${res.status} al validar la conclusión.`)
  return data as Moderacion
}

async function* readLines(body: ReadableStream<Uint8Array>) {
  const reader = body.getReader()
  const decoder = new TextDecoder()
  let buffer = ""
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split("\n")
    buffer = lines.pop() ?? ""
    yield* lines
  }
  buffer += decoder.decode()
  if (buffer) yield buffer
}
