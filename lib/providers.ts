import type { ChatMessage } from "@/lib/chat-types"

/** Error de un proveedor con causa clara, para mapearlo a una respuesta HTTP. */
export type ProviderName = "ollama" | "openai" | "mistral"

export class ProviderError extends Error {
  constructor(
    public provider: ProviderName,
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
export const MISTRAL_MODEL = process.env.MISTRAL_MODEL ?? "mistral-small-latest"

const num = (v: string | undefined, d: number) =>
  Number(v) > 0 ? Number(v) : d
export const OLLAMA_TIMEOUT_MS = num(process.env.OLLAMA_TIMEOUT_MS, 180_000)
export const OPENAI_TIMEOUT_MS = num(process.env.OPENAI_TIMEOUT_MS, 60_000)

const API_NAME: Record<ProviderName, string> = {
  ollama: "Ollama",
  openai: "OpenAI",
  mistral: "Mistral",
}

async function post(
  provider: ProviderName,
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
        : `No se pudo conectar con la API de ${API_NAME[provider]}.`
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

const CHAT_URL = {
  openai: "https://api.openai.com/v1/chat/completions",
  mistral: "https://api.mistral.ai/v1/chat/completions",
}

/**
 * Chat Completions (formato OpenAI, que también acepta Mistral), sin streaming.
 * Con `json: true` el proveedor está obligado a devolver un objeto JSON
 * (`response_format: json_object`); el prompt debe describir sus claves.
 */
export async function chatCompletion(
  provider: "openai" | "mistral",
  apiKey: string,
  system: string,
  messages: Msg[],
  signal: AbortSignal,
  options: { json?: boolean } = {}
): Promise<string> {
  const data = await post(
    provider,
    CHAT_URL[provider],
    { Authorization: `Bearer ${apiKey}` },
    {
      model: provider === "openai" ? OPENAI_MODEL : MISTRAL_MODEL,
      messages: [{ role: "system", content: system }, ...messages],
      ...(options.json && { response_format: { type: "json_object" } }),
    },
    OPENAI_TIMEOUT_MS,
    signal
  )
  const text = (data as { choices?: { message?: { content?: string } }[] })
    .choices?.[0]?.message?.content
  if (!text?.trim())
    throw new ProviderError(
      provider,
      "http",
      `${API_NAME[provider]} devolvió una respuesta vacía.`
    )
  return text.trim()
}

export function openaiChat(
  apiKey: string,
  system: string,
  messages: Msg[],
  signal: AbortSignal
): Promise<string> {
  return chatCompletion("openai", apiKey, system, messages, signal)
}
