/**
 * Síntesis de un debate: acuerdos, desacuerdos y una cuestión abierta.
 * Sin dependencias de servidor: lo usan el navegador (moderadora de la Card)
 * y /api/debate.
 */
import type { ChatMessage } from "@/lib/chat-types"
import {
  CATALOGO_PROMPT,
  validarExpresion,
  type ExpresionValidada,
} from "@/lib/expresiones"
import { leerJsonTolerante } from "@/lib/json-tolerante"
import { PERSONALITIES } from "@/lib/personalities"
import { PARTICIPANTS, type Perfiles, type Seat, type Turno } from "@/lib/mesa"

export type SynthesisData = {
  acuerdos: string[]
  desacuerdos: string[]
  cuestion_abierta: string
}

/** Conclusión de la moderadora de la Mesa: síntesis + expresión validada. */
export type Moderacion = SynthesisData & ExpresionValidada

/** Estructura que Ollama está obligado a devolver (parámetro `format`). */
export const SYNTHESIS_SCHEMA = {
  type: "object",
  properties: {
    acuerdos: { type: "array", items: { type: "string" } },
    desacuerdos: { type: "array", items: { type: "string" } },
    cuestion_abierta: { type: "string" },
  },
  required: ["acuerdos", "desacuerdos", "cuestion_abierta"],
}

/** Extrae el JSON de la respuesta. Lanza un Error si no es válido. */
export function parseSynthesis(text: string): SynthesisData {
  // DeepSeek 8B a veces se sale del formato (comillas sin escapar, comas de
  // más…): se intenta reparar antes de dar la síntesis por ilegible.
  const data: {
    acuerdos?: unknown
    desacuerdos?: unknown
    cuestion_abierta?: unknown
  } | null = leerJsonTolerante(text)
  if (!data) throw new Error("La síntesis de DeepSeek no es un JSON válido.")
  const list = (v: unknown) =>
    Array.isArray(v) ? v.map(aTexto).filter((s) => s.trim()) : []
  return {
    acuerdos: list(data.acuerdos),
    desacuerdos: list(data.desacuerdos),
    cuestion_abierta: String(data.cuestion_abierta ?? "").trim(),
  }
}

/**
 * Convierte un elemento de la lista en una frase. DeepSeek a veces devuelve un
 * desacuerdo como objeto ({"OpenAI": "…", "Mistral": "…"}) en vez de texto:
 * se escribe «OpenAI: …; Mistral: …» en lugar de «[object Object]».
 */
function aTexto(v: unknown): string {
  if (v === null || v === undefined) return ""
  if (typeof v === "string") return v.trim()
  if (Array.isArray(v)) return v.map(aTexto).filter(Boolean).join("; ")
  if (typeof v === "object")
    return Object.entries(v)
      .map(([k, x]) => {
        const t = aTexto(x)
        return t ? `${k}: ${t}` : ""
      })
      .filter(Boolean)
      .join("; ")
  return String(v)
}

/**
 * Valida la respuesta cruda de DeepSeek como moderadora: la síntesis y la
 * expresión (`idle` si falta o no está en el catálogo). Se ejecuta en el
 * servidor, en POST /api/moderacion. Lanza un Error si no hay JSON legible.
 */
export function parseModeracion(text: string): Moderacion {
  const sintesis = parseSynthesis(text)
  return { ...sintesis, ...validarExpresion(leerJsonTolerante(text)?.expresion) }
}

const A = PARTICIPANTS.openai.nombre
const B = PARTICIPANTS.mistral.nombre

export const MODERATOR_PROMPT = `Eres la moderadora de un debate entre dos modelos de IA, ${A} y ${B}. Recibirás la transcripción completa. Resume con fidelidad lo que dijeron, sin añadir hechos ni opiniones propias y sin tomar partido.

Reglas de fidelidad:
- Un acuerdo solo existe si ${A} y ${B} lo afirman los dos. Si solo uno lo dice, no es un acuerdo.
- Cada desacuerdo debe decir, en una sola frase, qué sostiene ${A} y qué sostiene ${B}.
- Cada elemento de "acuerdos" y "desacuerdos" es una frase de texto, nunca un objeto.
- Nombra siempre a los participantes como "${A}" y "${B}".
- Si no hay acuerdos o desacuerdos, devuelve una lista vacía.
- Dentro de los textos no uses nunca comillas dobles ("): si citas algo, usa «comillas latinas».

Tienes un avatar animado. En "expresion" elige UNA expresión que refleje cómo ha ido el debate, por ejemplo: success si llegaron a acuerdos claros, ponder si el resultado es equilibrado o abierto, shake si fue muy polarizado, affirm si el tono fue constructivo, dizzy si fue confuso, bow para cerrar con cortesía.
Catálogo (usa exactamente uno de estos identificadores): ${CATALOGO_PROMPT}.

Responde SOLO con un objeto JSON con exactamente estas claves:
{"acuerdos": ["..."], "desacuerdos": ["..."], "cuestion_abierta": "...", "expresion": "..."}
"cuestion_abierta" es una pregunta concreta que el debate plantea y deja sin resolver. No puede ser la pregunta original repetida. Escribe en español.`

export function buildModeratorMessages(
  pregunta: string,
  perfiles: Perfiles,
  turnos: Turno[]
): ChatMessage[] {
  const who = (["openai", "mistral"] as const)
    .map(
      (s) =>
        `${PARTICIPANTS[s].nombre} (personalidad ${PERSONALITIES[perfiles[s]].nombre.toLowerCase()})`
    )
    .join(" y ")
  const transcript = turnos
    .map((t) => `${PARTICIPANTS[t.modelo as Seat].nombre} dice:\n${t.texto}`)
    .join("\n\n")
  return [
    {
      role: "user",
      content: `Pregunta: «${pregunta}»\nParticipantes: ${who}.\n\nTRANSCRIPCIÓN:\n\n${transcript}`,
    },
  ]
}
