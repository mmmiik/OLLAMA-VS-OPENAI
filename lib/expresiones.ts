/**
 * Catálogo de las 28 expresiones de BoopFace que pide el enunciado y la
 * validación de lo que devuelve cada modelo. Sin dependencias de servidor:
 * lo usan las rutas /api/turnos y /api/moderacion y la edición especial.
 */

/** Identificador (el que recibe `avatar.play()`) → nombre en español. */
export const EXPRESIONES = {
  idle: "Reposo",
  bored: "Aburrido",
  "waiting-spin": "Espera · giro",
  "waiting-wrap": "Espera · vuelta",
  "waiting-wave": "Espera · ola",
  input: "Escribiendo",
  affirm: "Asentir",
  success: "Éxito",
  failure: "Fallo",
  wary: "Recelo",
  inspect: "Examinar",
  observe: "Observar",
  think: "Pensar",
  ponder: "Cavilar",
  bow: "Reverencia",
  angry: "Enfado",
  refuse: "Negar",
  shake: "Apartar la vista",
  surprise: "Sorpresa",
  love: "Amor",
  wink: "Guiño",
  smug: "Presumido",
  bounce: "Rebote",
  "smug-bounce": "Rebote presumido",
  dizzy: "Mareo",
  random: "Azar",
  sleep: "Dormir",
  wake: "Despertar",
} as const

export type Expresion = keyof typeof EXPRESIONES

export const EXPRESION_IDS = Object.keys(EXPRESIONES) as Expresion[]

/** Expresión que se usa cuando falta o no está en el catálogo. */
export const EXPRESION_POR_DEFECTO: Expresion = "idle"

export function isExpresion(value: unknown): value is Expresion {
  return typeof value === "string" && Object.hasOwn(EXPRESIONES, value)
}

/** Resultado de validar la expresión que propone un modelo. */
export type ExpresionValidada = {
  expresion: Expresion
  /** Lo que propuso el modelo cuando no era válido (o null si no envió nada). */
  expresion_recibida?: string | null
}

/**
 * Valida la expresión propuesta. Si falta o no pertenece al catálogo devuelve
 * `idle` y guarda lo recibido para poder mostrarlo.
 */
export function validarExpresion(value: unknown): ExpresionValidada {
  if (isExpresion(value)) return { expresion: value }
  return {
    expresion: EXPRESION_POR_DEFECTO,
    expresion_recibida:
      value === undefined || value === null ? null : String(value),
  }
}

/** Extrae el primer objeto JSON de un texto (los modelos a veces añaden texto alrededor). */
export function extraerJson(text: string): Record<string, unknown> | null {
  const start = text.indexOf("{")
  const end = text.lastIndexOf("}")
  if (start < 0 || end <= start) return null
  try {
    const data: unknown = JSON.parse(text.slice(start, end + 1))
    return typeof data === "object" && data !== null && !Array.isArray(data)
      ? (data as Record<string, unknown>)
      : null
  } catch {
    return null
  }
}

/**
 * Lee la respuesta de un participante: `{ "texto": "...", "expresion": "..." }`.
 * El texto nunca se pierde: si el JSON está roto o no trae `texto`, se usa la
 * respuesta completa; si la expresión no es válida, se usa `idle`.
 */
export function parseIntervencion(
  raw: string
): { texto: string; titulo?: string } & ExpresionValidada {
  const data = extraerJson(raw)
  const texto =
    typeof data?.texto === "string" && data.texto.trim()
      ? data.texto.trim()
      : raw.trim()
  const titulo = limpiarTitulo(data?.titulo)
  return { texto, ...(titulo && { titulo }), ...validarExpresion(data?.expresion) }
}

/**
 * Titular del turno: sin comillas ni punto final y como mucho 4 palabras
 * (se piden 1 o 2). Si no es texto o queda vacío, no hay titular.
 */
function limpiarTitulo(v: unknown): string | undefined {
  if (typeof v !== "string") return undefined
  const t = v
    .replace(/["«»“”]/g, "")
    .replace(/[.:;,]+$/, "")
    .trim()
    .split(/\s+/)
    .slice(0, 4)
    .join(" ")
  return t ? t.slice(0, 40) : undefined
}

/** Lista del catálogo para los prompts: `idle (Reposo), bored (Aburrido), …`. */
export const CATALOGO_PROMPT = EXPRESION_IDS.map(
  (id) => `${id} (${EXPRESIONES[id]})`
).join(", ")
