import type { ChatMessage } from "@/lib/chat-types"
import { POLITICAL_EXPERT_PROMPT } from "@/lib/personas"

export type Provider = "ollama" | "openai" | "mistral"

// Next.js solo inlinea en el bundle del navegador las variables NEXT_PUBLIC_
// escritas literalmente (process.env.NEXT_PUBLIC_X). Se congelan en `next build`.
export const OLLAMA_URL =
  process.env.NEXT_PUBLIC_OLLAMA_URL ?? "http://localhost:11434"
export const OLLAMA_MODEL =
  process.env.NEXT_PUBLIC_OLLAMA_MODEL ?? "deepseek-r1:8b"

/** OpenAI y Mistral pasan por el servidor: sus API keys nunca llegan al navegador. */
const SERVER_ENDPOINTS: Record<Exclude<Provider, "ollama">, string> = {
  openai: "/api/openai",
  mistral: "/api/mistral",
}

/**
 * Devuelve la respuesta del modelo en streaming, fragmento a fragmento.
 * - "ollama": el NAVEGADOR llama directamente al Ollama del usuario (localhost).
 * - "openai" / "mistral": se llama a la ruta del servidor correspondiente.
 */
export async function* streamReply(
  provider: Provider,
  messages: ChatMessage[],
  signal: AbortSignal
): AsyncGenerator<string> {
  if (provider === "ollama") {
    yield* streamOllama(messages, signal)
  } else {
    yield* streamServer(SERVER_ENDPOINTS[provider], messages, signal)
  }
}

async function* streamOllama(
  messages: ChatMessage[],
  signal: AbortSignal
): AsyncGenerator<string> {
  let res: Response
  try {
    res = await fetch(`${OLLAMA_URL}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        messages: [
          { role: "system", content: POLITICAL_EXPERT_PROMPT },
          ...messages.filter(
            (m) => m.role === "user" || m.role === "assistant"
          ),
        ],
        stream: true,
        think: false,
      }),
      signal,
    })
  } catch (err) {
    if (signal.aborted) throw err
    throw new Error(
      `No se pudo conectar con Ollama en ${OLLAMA_URL}. Revisa que Ollama esté abierto en este ordenador, que el modelo ${OLLAMA_MODEL} esté descargado (ollama pull ${OLLAMA_MODEL}) y que OLLAMA_ORIGINS incluya ${window.location.origin}.`
    )
  }

  if (!res.ok || !res.body) {
    const detail = await res.json().catch(() => null)
    throw new Error(
      `Ollama respondió ${res.status}: ${detail?.error ?? "error desconocido"}`
    )
  }

  // Ollama devuelve NDJSON: un objeto JSON por línea.
  for await (const line of readLines(res.body)) {
    if (!line.trim()) continue
    const data = JSON.parse(line)
    if (data.error) throw new Error(`Ollama: ${data.error}`)
    const text: string | undefined = data.message?.content
    if (text) yield text
  }
}

async function* streamServer(
  endpoint: string,
  messages: ChatMessage[],
  signal: AbortSignal
): AsyncGenerator<string> {
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages }),
    signal,
  })
  if (!res.ok || !res.body) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error ?? `Error ${res.status}`)
  }
  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    const text = decoder.decode(value, { stream: true })
    if (text) yield text
  }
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
