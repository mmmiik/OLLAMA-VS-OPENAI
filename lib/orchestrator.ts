import type { ChatMessage } from "@/lib/chat-types"
import { PROFILES, SYNTHESIS_PROMPT, type ProfileId } from "@/lib/profiles"
import {
  OLLAMA_MODEL,
  OPENAI_MODEL,
  ollamaChat,
  openaiChat,
  ProviderError,
} from "@/lib/providers"

export type Seat = "ollama" | "openai"
export const SEATS: Seat[] = ["ollama", "openai"] // empieza DeepSeek

export type DebateRequest = {
  pregunta: string
  perfiles: Record<Seat, ProfileId>
  rondas: number
}

export type Turno = {
  n: number
  ronda: number
  participante: Seat
  modelo: string
  perfil: ProfileId
  texto: string
}

export type Sintesis = {
  modelo: string
  acuerdos: string[]
  desacuerdos: string[]
  cuestion_abierta: string
}

/** Estructura que Ollama está obligado a devolver en la síntesis. */
const SYNTHESIS_SCHEMA = {
  type: "object",
  properties: {
    acuerdos: { type: "array", items: { type: "string" } },
    desacuerdos: { type: "array", items: { type: "string" } },
    cuestion_abierta: { type: "string" },
  },
  required: ["acuerdos", "desacuerdos", "cuestion_abierta"],
}

/** Letra con la que la síntesis identifica a cada participante. */
const LETTER: Record<Seat, "A" | "B"> = { ollama: "A", openai: "B" }

/** Quita encabezados que DeepSeek añade a veces ("# Respuesta de Demos", "**Demos:**"). */
function stripHeading(text: string): string {
  return text
    .replace(/^(\s*(#{1,6}\s[^\n]*|\*\*[^*\n]{1,40}\*\*:?)\s*\n)+/, "")
    .trim()
}

const MODEL: Record<Seat, string> = {
  ollama: `ollama/${OLLAMA_MODEL}`,
  openai: `openai/${OPENAI_MODEL}`,
}

/** Historial desde el punto de vista de `seat`: lo suyo es "assistant", lo del otro "user". */
function messagesFor(
  req: DebateRequest,
  turnos: Turno[],
  seat: Seat,
  ronda: number
): ChatMessage[] {
  const other = SEATS.find((s) => s !== seat)!
  const otherLabel = PROFILES[req.perfiles[other]].label
  const raw: ChatMessage[] = [
    {
      role: "user",
      content: `Pregunta a debatir: «${req.pregunta}»\nTu interlocutor tiene este perfil: ${otherLabel}.`,
    },
    ...turnos.map<ChatMessage>((t) =>
      t.participante === seat
        ? { role: "assistant", content: t.texto }
        : {
            role: "user",
            content: `Tu interlocutor (${otherLabel}) dice: ${t.texto}`,
          }
    ),
  ]
  const merged: ChatMessage[] = []
  for (const m of raw) {
    const last = merged.at(-1)
    if (last && last.role === m.role) last.content += `\n\n${m.content}`
    else merged.push({ ...m })
  }
  merged.at(-1)!.content +=
    `\n\n[Moderador: intervención ${ronda} de ${req.rondas}. ${
      ronda === 1
        ? "Fija tu postura."
        : "Responde a lo último que ha dicho tu interlocutor."
    } Mantén tu perfil, máximo 100 palabras, en prosa y sin markdown.]`
  return merged
}

function parseSynthesis(text: string): Omit<Sintesis, "modelo"> {
  const json = text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)
  let data: {
    acuerdos?: unknown
    desacuerdos?: unknown
    cuestion_abierta?: unknown
  }
  try {
    data = JSON.parse(json)
  } catch {
    throw new ProviderError(
      "ollama",
      "http",
      "La síntesis de ollama no es un JSON válido."
    )
  }
  const list = (v: unknown) =>
    Array.isArray(v) ? v.map(String).filter((s) => s.trim()) : []
  return {
    acuerdos: list(data.acuerdos),
    desacuerdos: list(data.desacuerdos),
    cuestion_abierta: String(data.cuestion_abierta ?? "").trim(),
  }
}

export async function runDebate(
  req: DebateRequest,
  openaiKey: string,
  signal: AbortSignal
): Promise<{ turnos: Turno[]; sintesis: Sintesis }> {
  const turnos: Turno[] = []
  for (let ronda = 1; ronda <= req.rondas; ronda++) {
    for (const seat of SEATS) {
      const system = PROFILES[req.perfiles[seat]].prompt
      const msgs = messagesFor(req, turnos, seat, ronda)
      const texto =
        seat === "ollama"
          ? await ollamaChat(system, msgs, signal)
          : await openaiChat(openaiKey, system, msgs, signal)
      turnos.push({
        n: turnos.length + 1,
        ronda,
        participante: seat,
        modelo: MODEL[seat],
        perfil: req.perfiles[seat],
        texto: stripHeading(texto),
      })
    }
  }

  // DeepSeek (local) recibe el diálogo completo y lo sintetiza.
  const who = SEATS.map(
    (s) => `${LETTER[s]} = ${PROFILES[req.perfiles[s]].label}`
  ).join("; ")
  const transcript = turnos
    .map((t) => `${LETTER[t.participante]} dice:\n${t.texto}`)
    .join("\n\n")
  const raw = await ollamaChat(
    SYNTHESIS_PROMPT,
    [
      {
        role: "user",
        content: `Pregunta: «${req.pregunta}»\nParticipantes: ${who}.\n\nDIÁLOGO:\n\n${transcript}`,
      },
    ],
    signal,
    { schema: SYNTHESIS_SCHEMA, temperature: 0.2, maxTokens: 4096 }
  )
  return { turnos, sintesis: { modelo: MODEL.ollama, ...parseSynthesis(raw) } }
}
