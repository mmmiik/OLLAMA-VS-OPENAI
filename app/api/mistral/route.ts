import { chatCompletionStream, parseMessages, withSystem } from "@/lib/llm"
import { JUDGE_PROMPT } from "@/lib/personas"

const MISTRAL_URL = "https://api.mistral.ai/v1/chat/completions"
const MISTRAL_MODEL = process.env.MISTRAL_MODEL ?? "mistral-small-latest"

export async function POST(request: Request) {
  const apiKey = process.env.MISTRAL_API_KEY
  if (!apiKey) {
    return Response.json(
      { error: "Falta MISTRAL_API_KEY en .env.local" },
      { status: 500 }
    )
  }

  const messages = await parseMessages(request)
  if (messages instanceof Response) return messages

  return chatCompletionStream({
    provider: "Mistral",
    url: MISTRAL_URL,
    apiKey,
    model: MISTRAL_MODEL,
    messages: withSystem(JUDGE_PROMPT, messages),
    signal: request.signal,
  })
}
