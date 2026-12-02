import type { ChatMessage } from "@/lib/chat-types"

/** Error de un proveedor con causa clara, para mapearlo a una respuesta HTTP. */
export class ProviderError extends Error {
  constructor(
    public provider: "ollama" | "openai",
    public kind: "timeout" | "unreachable" | "http",
    message: string,
    public upstreamStatus?: number
  ) {
    super(message)
  }
}

export const OLLAMA_HOST = process.env.OLLAMA_HOST ?? "http://localhost:11434"
export const OLLAMA_MODEL =
  process.env.OLLAMA_MODEL ??
  process.env.NEXT_PUBLIC_OLLAMA_MODEL ??
  "deepseek-r1:8b"
export const OPENAI_MODEL = process.env.OPENAI_MODEL ?? "gpt-4.1-mini"

const num = (v: string | undefined, d: number) =>
  Number(v) > 0 ? Number(v) : d
export const OLLAMA_TIMEOUT_MS = num(process.env.OLLAMA_TIMEOUT_MS, 180_000)
export const OPENAI_TIMEOUT_MS = num(process.env.OPENAI_TIMEOUT_MS, 60_000)

async function post(
  provider: "ollama" | "openai",
  url: string,
  headers: Record<string, string>,
  body: unknown,
  timeoutMs: number,
  signal: AbortSignal
): Promise<unknown> {
  let res: Response
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify(body),
      signal: AbortSignal.any([signal, AbortSignal.timeout(timeoutMs)]),
    })
  } catch (err) {
    if (err instanceof DOMException && err.name === "TimeoutError")
      throw new ProviderError(
        provider,
        "timeout",
        `${provider} no respondió en ${Math.round(timeoutMs / 1000)} s (tiempo de espera agotado).`
      )
    if (signal.aborted) throw err
    throw new ProviderError(
      provider,
      "unreachable",
      provider === "ollama"
        ? `No se pudo conectar con Ollama en ${OLLAMA_HOST}. Arranca Ollama (ollama serve) y comprueba que el modelo ${OLLAMA_MODEL} está descargado.`
        : "No se pudo conectar con la API de OpenAI."
    )
  }
  if (!res.ok) {
    const detail = await res.json().catch(() => null)
    const msg = detail?.error?.message ?? detail?.error ?? "error desconocido"
    throw new ProviderError(
      provider,
      "http",
      `${provider} respondió ${res.status}: ${msg}`,
      res.status
    )
  }
  return res.json()
}

type Msg = Pick<ChatMessage, "role" | "content">

export async function ollamaChat(
  system: string,
  messages: Msg[],
  signal: AbortSignal,
  opts: {
    /** Esquema JSON: Ollama solo puede generar esa estructura. */
    schema?: object
    temperature?: number
    /** Tope de tokens: evita respuestas sin fin (p. ej. bucles de espacios en JSON). */
    maxTokens?: number
  } = {}
): Promise<string> {
  const data = await post(
    "ollama",
    `${OLLAMA_HOST}/api/chat`,
    {},
    {
      model: OLLAMA_MODEL,
      messages: [{ role: "system", content: system }, ...messages],
      stream: false,
      think: false,
      ...(opts.schema ? { format: opts.schema } : {}),
      options: {
        num_predict: opts.maxTokens ?? 4096,
        ...(opts.temperature !== undefined
          ? { temperature: opts.temperature }
          : {}),
      },
    },
    OLLAMA_TIMEOUT_MS,
    signal
  )
  const text = (data as { message?: { content?: string } }).message?.content
  if (!text?.trim())
    throw new ProviderError(
      "ollama",
      "http",
      "ollama devolvió una respuesta vacía."
    )
  return text.trim()
}

export async function openaiChat(
  apiKey: string,
  system: string,
  messages: Msg[],
  signal: AbortSignal
): Promise<string> {
  const data = await post(
    "openai",
    "https://api.openai.com/v1/chat/completions",
    { Authorization: `Bearer ${apiKey}` },
    {
      model: OPENAI_MODEL,
      messages: [{ role: "system", content: system }, ...messages],
    },
    OPENAI_TIMEOUT_MS,
    signal
  )
  const text = (data as { choices?: { message?: { content?: string } }[] })
    .choices?.[0]?.message?.content
  if (!text?.trim())
    throw new ProviderError(
      "openai",
      "http",
      "openai devolvió una respuesta vacía."
    )
  return text.trim()
}
