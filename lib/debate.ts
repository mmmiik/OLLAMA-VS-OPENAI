import type { ChatMessage } from "@/lib/chat-types"
import { OLLAMA_MODEL, type Provider } from "@/lib/stream"

export const ROUNDS = 5

export type SpeakerId = "demos" | "tribuno"

/** Clases de color literales (Tailwind solo genera las que aparecen escritas). */
export type Accent = {
  text: string
  border: string
  bar: string
  dot: string
}

export type Participant = {
  name: string
  model: string
  provider: Provider
  accent: Accent
}

export const SPEAKERS: Record<SpeakerId, Participant> = {
  demos: {
    name: "Demos",
    model: `Ollama · ${OLLAMA_MODEL}`,
    provider: "ollama",
    accent: {
      text: "text-sky-200",
      border: "border-sky-300",
      bar: "bg-sky-300",
      dot: "bg-sky-300",
    },
  },
  tribuno: {
    name: "Tribuno",
    model: "OpenAI",
    provider: "openai",
    accent: {
      text: "text-amber-200",
      border: "border-amber-300",
      bar: "bg-amber-300",
      dot: "bg-amber-300",
    },
  },
}

/** Orden de intervención: empieza Demos y se alternan. */
export const ORDER: SpeakerId[] = ["demos", "tribuno"]

export type Turn = { speaker: SpeakerId; round: number; content: string }

function moderatorNote(round: number, opponent: string) {
  const base = `[Moderador: estás en un debate público contra ${opponent}. Intervención ${round} de ${ROUNDS}. Responde directamente a lo último que ha dicho tu oponente, mantén tu personalidad y no superes las 120 palabras. Habla en prosa, como en un debate oral: sin títulos, encabezados, listas ni formato markdown.`
  if (round === 1)
    return `${base} Es tu intervención inicial: fija tu postura sobre el tema.]`
  if (round === ROUNDS)
    return `${base} Esta es tu QUINTA Y ÚLTIMA intervención: ofrece tu opinión final a modo de epílogo y conclusión del debate, cerrando tu postura.]`
  return `${base}]`
}

/**
 * Construye el historial desde el punto de vista de `speaker`:
 * sus turnos son "assistant" y los del oponente "user".
 */
export function buildMessages(
  topic: string,
  turns: Turn[],
  speaker: SpeakerId
): ChatMessage[] {
  const opponentId = ORDER.find((s) => s !== speaker)!
  const opponent = SPEAKERS[opponentId].name
  const round = turns.filter((t) => t.speaker === speaker).length + 1

  const raw: ChatMessage[] = [
    {
      role: "user",
      content: `Tema u opinión propuesta por el público: «${topic}»`,
    },
    ...turns.map<ChatMessage>((t) =>
      t.speaker === speaker
        ? { role: "assistant", content: t.content }
        : { role: "user", content: `${opponent} dice: ${t.content}` }
    ),
  ]

  // Fusiona mensajes consecutivos del mismo rol
  const merged: ChatMessage[] = []
  for (const m of raw) {
    const last = merged[merged.length - 1]
    if (last && last.role === m.role) last.content += `\n\n${m.content}`
    else merged.push({ ...m })
  }

  // El último siempre es "user": le añadimos la nota del moderador
  merged[merged.length - 1].content += `\n\n${moderatorNote(round, opponent)}`
  return merged
}

export const JUDGE: Participant = {
  name: "Aequitas",
  model: "Mistral",
  provider: "mistral",
  accent: {
    text: "text-emerald-200",
    border: "border-emerald-300",
    bar: "bg-emerald-300",
    dot: "bg-emerald-300",
  },
}

/** Mensaje para la jueza: la transcripción completa del debate. */
export function buildVerdictMessages(
  topic: string,
  turns: Turn[]
): ChatMessage[] {
  const transcript = turns
    .map(
      (t) =>
        `${SPEAKERS[t.speaker].name} (intervención ${t.round}/${ROUNDS}):\n${t.content}`
    )
    .join("\n\n")
  const [a, b] = ORDER.map((s) => SPEAKERS[s].name)
  return [
    {
      role: "user",
      content: `Tema u opinión propuesta por el público: «${topic}»\n\nParticipantes: ${a} y ${b}.\n\nTRANSCRIPCIÓN DEL DEBATE:\n\n${transcript}\n\nEmite tu veredicto sobre quién tiene la razón, basándote en los argumentos positivos y negativos de cada uno.`,
    },
  ]
}

export type Verdict = {
  speakers: {
    id: SpeakerId
    positives: string
    negatives: string
    score: number | null
  }[]
  verdict: string
}

const LABEL =
  /(ARGUMENTOS\s+(POSITIVOS|NEGATIVOS)\s+DE\s+([^:\n]+?)|PUNTUACI[ÓO]N|VEREDICTO)\s*:/gi

/**
 * Convierte el texto de la jueza (formato fijado en JUDGE_PROMPT) en secciones.
 * Devuelve null si no encaja, para mostrar el texto tal cual.
 */
export function parseVerdict(text: string): Verdict | null {
  const clean = text.replace(/[*#]/g, "")
  const matches = [...clean.matchAll(LABEL)]
  if (matches.length === 0) return null

  const speakers = ORDER.map((id) => ({
    id,
    positives: "",
    negatives: "",
    score: null as number | null,
  }))
  let scores = ""
  let verdict = ""

  matches.forEach((m, i) => {
    const start = m.index! + m[0].length
    const end = matches[i + 1]?.index ?? clean.length
    const body = clean.slice(start, end).trim()
    const label = m[1].toUpperCase()
    if (label.startsWith("ARGUMENTOS")) {
      const who = speakers.find((s) =>
        m[3].toLowerCase().includes(SPEAKERS[s.id].name.toLowerCase())
      )
      if (!who) return
      if (m[2].toUpperCase() === "POSITIVOS") who.positives = body
      else who.negatives = body
    } else if (label === "VEREDICTO") {
      verdict = body
    } else {
      scores = body
    }
  })

  for (const s of speakers) {
    const re = new RegExp(
      `${SPEAKERS[s.id].name}\\s*:?\\s*(\\d+(?:[.,]\\d+)?)\\s*/\\s*10`,
      "i"
    )
    const n = scores.match(re)?.[1]
    if (n) s.score = Math.min(10, Math.max(0, parseFloat(n.replace(",", "."))))
  }

  if (!verdict || speakers.some((s) => !s.positives && !s.negatives))
    return null
  return { speakers, verdict }
}
