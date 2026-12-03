/**
 * Datos compartidos por el cliente y el servidor de la mesa de debate:
 * OpenAI y Mistral debaten; DeepSeek (Ollama, local) modera.
 */
import type { ChatMessage } from "@/lib/chat-types"
import type { Expresion } from "@/lib/expresiones"
import { PERSONALITIES, type PersonalityId } from "@/lib/personalities"

/** Participantes del debate. */
export type Seat = "openai" | "mistral"
/** Cualquier modelo con avatar: los dos participantes y la moderadora. */
export type Hablante = Seat | "deepseek"

/** Orden de intervención: abre OpenAI y se alternan. */
export const SEATS: Seat[] = ["openai", "mistral"]
export const HABLANTES: Hablante[] = ["openai", "mistral", "deepseek"]
export const ROUNDS = 3
export const TOTAL_TURNS = ROUNDS * SEATS.length
export const MAX_QUESTION = 500

/**
 * Identidad de cada modelo. Estilo común (mismo avatar 3D, ojos oscuros, marco
 * de foto de prensa) y rasgos propios: color, forma de la cabeza y rol.
 */
export type Identidad = {
  nombre: string
  /** Rol visible junto al nombre. */
  rol: "Participante" | "Moderadora"
  /** Color del avatar (no es una clase de Tailwind). */
  color: string
  /** Color de la tinta sobre papel claro (contraste AA para texto). */
  tinta: string
  /** Redondez de la cabeza en BoopFace: 0 cuadrada, 50 por defecto, 100 redonda. */
  redondez: number
  /**
   * Filtro CSS que vira la skin de trama (rosa de serie) al color del modelo:
   * todos comparten la misma textura de papel impreso y cada uno su tono.
   */
  filtro: string
}

export const IDENTIDAD: Record<Hablante, Identidad> = {
  openai: {
    nombre: "OpenAI",
    rol: "Participante",
    color: "#f5a524",
    tinta: "#844d00",
    redondez: 100,
    filtro: "hue-rotate(62deg) saturate(1.35)",
  },
  mistral: {
    nombre: "Mistral",
    rol: "Participante",
    color: "#3ba7f0",
    tinta: "#09558c",
    redondez: 0,
    filtro: "hue-rotate(222deg)",
  },
  deepseek: {
    nombre: "DeepSeek",
    rol: "Moderadora",
    color: "#22b884",
    tinta: "#06633f",
    redondez: 50,
    filtro: "hue-rotate(175deg)",
  },
}

/** Atajos de compatibilidad (nombre de cada participante y de la moderadora). */
export const PARTICIPANTS: Record<Seat, Identidad> = {
  openai: IDENTIDAD.openai,
  mistral: IDENTIDAD.mistral,
}
export const MODERATOR = IDENTIDAD.deepseek

export type Perfiles = Record<Seat, PersonalityId>

/**
 * Un turno tal como lo recibe la interfaz (formato del enunciado). El modelo
 * genera `texto` y `expresion`; el servidor añade `modelo`, `personalidad`,
 * `version`, `n` y `ronda` a partir de la configuración.
 */
export type Turno = {
  n: number
  ronda: number
  /** Qué modelo ha generado el turno (lo fija el servidor, no el modelo). */
  modelo: Hablante
  /** Personalidad elegida por el usuario (null para la moderadora). */
  personalidad: PersonalityId | null
  texto: string
  /** Expresión validada: siempre pertenece al catálogo (`idle` si no era válida). */
  expresion: Expresion
  /** Lo que propuso el modelo cuando no era válido (o null si no envió nada). */
  expresion_recibida?: string | null
  /**
   * Una o dos palabras que resumen el argumento (las elige el propio modelo).
   * Es el titular del turno en el índice; puede faltar.
   */
  titulo?: string
  /** Versión concreta del modelo, p. ej. "mistral-small-latest". */
  version: string
}

/** Líneas NDJSON que envía POST /api/turnos. */
export type TurnosEvent =
  | { tipo: "turno"; turno: Turno }
  | { tipo: "fin" }
  | { tipo: "error"; error: string; proveedor?: string; tipo_error?: string }

/**
 * Historial desde el punto de vista de `seat`: sus turnos son "assistant" y
 * los del otro "user". Incluye la personalidad del interlocutor.
 */
export function buildTurnMessages(
  pregunta: string,
  perfiles: Perfiles,
  turnos: Turno[],
  seat: Seat,
  ronda: number
): ChatMessage[] {
  const other = SEATS.find((s) => s !== seat)!
  const otherName = PARTICIPANTS[other].nombre
  const otherPersonality = PERSONALITIES[perfiles[other]].nombre.toLowerCase()

  const raw: ChatMessage[] = [
    {
      role: "user",
      content: `Pregunta a debatir: «${pregunta}»\nTu interlocutor es ${otherName}, con personalidad ${otherPersonality}.`,
    },
    ...turnos.map<ChatMessage>((t) =>
      t.modelo === seat
        ? { role: "assistant", content: t.texto }
        : { role: "user", content: `${otherName} dice: ${t.texto}` }
    ),
  ]

  // Las API exigen alternar roles: fusionamos mensajes consecutivos del mismo rol.
  const merged: ChatMessage[] = []
  for (const m of raw) {
    const last = merged.at(-1)
    if (last && last.role === m.role) last.content += `\n\n${m.content}`
    else merged.push({ ...m })
  }

  const nota =
    ronda === 1
      ? "Es tu intervención inicial: fija tu postura."
      : ronda === ROUNDS
        ? "Es tu última intervención: responde y cierra tu postura."
        : "Responde a lo último que ha dicho tu interlocutor."
  merged.at(-1)!.content +=
    `\n\n[Moderación: intervención ${ronda} de ${ROUNDS}. ${nota}]`
  return merged
}
