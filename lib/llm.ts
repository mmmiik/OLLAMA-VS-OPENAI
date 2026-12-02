import type { ChatMessage } from "@/lib/chat-types"

/** Lee y valida `{ messages }` del body. Devuelve un Response 400 si no es válido. */
export async function parseMessages(
  request: Request
): Promise<ChatMessage[] | Response> {
  try {
    const body = await request.json()
    const messages = body.messages
    if (!Array.isArray(messages) || messages.length === 0) throw new Error()
    return messages
  } catch {
    return Response.json(
      { error: "Body inválido: se espera { messages: ChatMessage[] }" },
      { status: 400 }
    )
  }
}

/**
 * Antepone el system prompt. Solo aceptamos user/assistant del cliente
 * para que no pueda sobrescribir la personalidad.
 */
export function withSystem(system: string, messages: ChatMessage[]) {
  return [
    { role: "system", content: system },
    ...messages.filter((m) => m.role === "user" || m.role === "assistant"),
  ]
}

/**
 * Llama a una API compatible con OpenAI Chat Completions (OpenAI, Mistral...)
 * en streaming y devuelve un Response de texto plano con solo el contenido.
 */
export async function chatCompletionStream({
  provider,
  url,
  apiKey,
  model,
  messages,
  signal,
}: {
  provider: string
  url: string
  apiKey: string
  model: string
  messages: { role: string; content: string }[]
  signal: AbortSignal
}): Promise<Response> {
  let upstream: Response
  try {
    upstream = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({ model, messages, stream: true }),
      signal,
    })
  } catch {
    return Response.json(
      { error: `No se pudo conectar con ${provider}` },
      { status: 502 }
    )
  }

  if (!upstream.ok || !upstream.body) {
    const detail = await upstream.json().catch(() => null)
    const message =
      detail?.error?.message ?? detail?.message ?? "error desconocido"
    return Response.json(
      { error: `${provider} respondió ${upstream.status}: ${message}` },
      { status: 502 }
    )
  }

  // Server-Sent Events: líneas "data: {...}" y al final "data: [DONE]".
  const decoder = new TextDecoder()
  const encoder = new TextEncoder()
  let buffer = ""

  function emit(
    line: string,
    controller: TransformStreamDefaultController<Uint8Array>
  ) {
    const trimmed = line.trim()
    if (!trimmed.startsWith("data:")) return
    const payload = trimmed.slice(5).trim()
    if (payload === "[DONE]") return
    const data = JSON.parse(payload)
    if (data.error) throw new Error(data.error.message ?? String(data.error))
    const text: string | undefined = data.choices?.[0]?.delta?.content
    if (text) controller.enqueue(encoder.encode(text))
  }

  const toText = new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      buffer += decoder.decode(chunk, { stream: true })
      const lines = buffer.split("\n")
      buffer = lines.pop() ?? ""
      for (const line of lines) emit(line, controller)
    },
    flush(controller) {
      emit(buffer, controller)
    },
  })

  return new Response(upstream.body.pipeThrough(toText), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-cache",
    },
  })
}
