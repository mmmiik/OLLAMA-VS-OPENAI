import { chatCompletionStream, parseMessages, withSystem } from "@/lib/llm"
import { EXTREMIST_PROMPT } from "@/lib/personas"

const OPENAI_URL = "https://api.openai.com/v1/chat/completions"
const OPENAI_MODEL = process.env.OPENAI_MODEL ?? "gpt-4.1-mini"

export async function POST(request: Request) {
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) {
    return Response.json(
      { error: "Falta OPENAI_API_KEY en .env.local" },
      { status: 500 }
    )
  }

  const messages = await parseMessages(request)
  if (messages instanceof Response) return messages

  return chatCompletionStream({
    provider: "OpenAI",
    url: OPENAI_URL,
    apiKey,
    model: OPENAI_MODEL,
    messages: withSystem(EXTREMIST_PROMPT, messages),
    signal: request.signal,
  })
}
