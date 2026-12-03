/**
 * Edición especial: un turno por cada una de las 28 expresiones de BoopFace,
 * repartidos entre los tres avatares, y un turno final con una expresión que
 * no existe. Se muestra con el MISMO visor y la misma reproducción
 * (`avatar.play(turno.expresion)`) que el debate real.
 */
import {
  EXPRESION_IDS,
  parseIntervencion,
  type Expresion,
} from "@/lib/expresiones"
import type { Hablante, Turno } from "@/lib/mesa"
import type { PersonalityId } from "@/lib/personalities"

const PERSONALIDAD: Record<Hablante, PersonalityId | null> = {
  openai: "creativa",
  mistral: "esceptica",
  deepseek: null,
}

const VERSION: Record<Hablante, string> = {
  openai: "gpt-4.1-mini",
  mistral: "mistral-small-latest",
  deepseek: "deepseek-r1:8b",
}

/** Quién pone cara a cada expresión y qué dice en ese momento. */
const GUION: [Expresion, Hablante, string][] = [
  ["idle", "openai", "Empiezo en reposo: así está un avatar cuando no expresa nada en particular, esperando su turno."],
  ["bored", "mistral", "Otra vez el mismo argumento… Cuando un debate da vueltas sobre lo mismo, me aburro y miro a los lados."],
  ["waiting-spin", "deepseek", "Ollama está cargando mi modelo. Mientras espero, mis ojos giran de un lado a otro."],
  ["waiting-wrap", "deepseek", "Sigo esperando la transcripción completa: los ojos salen por un lado y vuelven a entrar por el otro."],
  ["waiting-wave", "deepseek", "Ya casi está. Mientras llega la respuesta, mis ojos suben y bajan por turnos, como una ola."],
  ["input", "openai", "Estoy redactando mi réplica. Mis ojos se convierten en cursores que parpadean mientras escribo."],
  ["affirm", "mistral", "Ese dato sí es convincente. Asiento: lo acepto como evidencia."],
  ["success", "openai", "¡Hemos encontrado un punto de acuerdo! Así celebro un objetivo cumplido."],
  ["failure", "mistral", "Lo reconozco: mi argumento no se sostiene. Bajo la cabeza y la mirada."],
  ["wary", "mistral", "¿De dónde sale esa cifra? No me fío todavía: te miro con recelo de arriba abajo."],
  ["inspect", "mistral", "Déjame revisar ese estudio con calma. Entorno los ojos y lo examino línea a línea."],
  ["observe", "deepseek", "Me acerco con los ojos muy abiertos para leer con atención lo que acaba de decir OpenAI."],
  ["think", "openai", "Miro hacia arriba y giro despacio: estoy pensando la respuesta antes de hablar."],
  ["ponder", "openai", "Tiene ventajas y riesgos. Miro abajo, a un lado y al otro: lo estoy cavilando."],
  ["bow", "openai", "Gracias por tu argumento, Mistral. Una reverencia antes de continuar."],
  ["angry", "mistral", "Eso es una falacia y no pienso aceptarla. Los ojos bajan y fulminan."],
  ["refuse", "mistral", "No. Esa propuesta no la apoyo, y niego con la cabeza para que quede claro."],
  ["shake", "mistral", "Prefiero no mirar ese ejemplo tan forzado: aparto la vista y la cabeza la sigue."],
  ["surprise", "openai", "¡No esperaba que estuvieras de acuerdo! Ojos muy abiertos por la sorpresa."],
  ["love", "openai", "Me encanta esta idea: es justo lo que buscábamos. Mis ojos se funden en un corazón."],
  ["wink", "mistral", "Tranquilo, era una pregunta trampa. Ladeo la cabeza y te guiño un ojo."],
  ["smug", "mistral", "Ya te dije que hacían falta datos. Entorno los ojos, un poco presumido."],
  ["bounce", "openai", "¡Qué buena ronda de debate! Reboto como una pelota de pura alegría."],
  ["smug-bounce", "mistral", "Mi contraejemplo ha funcionado: dos saltitos de orgullo, inclinándome a cada lado."],
  ["dizzy", "deepseek", "Tantos argumentos cruzados a la vez… Los ojos me dan vueltas: estoy mareada."],
  ["random", "openai", "Elijo un ejemplo al azar: mis ojos giran como los rodillos de una tragaperras."],
  ["sleep", "deepseek", "No hay actividad en la mesa, así que la moderadora cierra los ojos y duerme."],
  ["wake", "deepseek", "Vuelve la actividad: la moderadora abre los ojos y despierta, lista para moderar."],
]

/**
 * Turno 29: lo que devolvería un modelo con una expresión fuera del catálogo.
 * Pasa por `parseIntervencion`, la misma validación que aplica /api/turnos.
 */
const RESPUESTA_INVALIDA = JSON.stringify({
  texto:
    "Turno de comprobación: he propuesto la expresión «bailar», que no está en el catálogo. La validación conserva este texto y deja mi avatar en reposo (idle).",
  expresion: "bailar",
})

function turno(n: number, modelo: Hablante, rest: Pick<Turno, "texto" | "expresion" | "expresion_recibida">): Turno {
  return {
    n,
    ronda: 1,
    modelo,
    personalidad: PERSONALIDAD[modelo],
    version: VERSION[modelo],
    ...rest,
  }
}

export const EDICION_ESPECIAL: Turno[] = [
  ...GUION.map(([expresion, modelo, texto], i) =>
    turno(i + 1, modelo, { texto, expresion })
  ),
  turno(GUION.length + 1, "openai", parseIntervencion(RESPUESTA_INVALIDA)),
]

// Comprobación en desarrollo: el guion cubre las 28 expresiones, sin repetir.
if (process.env.NODE_ENV !== "production") {
  const usadas = new Set(GUION.map(([e]) => e))
  const faltan = EXPRESION_IDS.filter((e) => !usadas.has(e))
  if (faltan.length || usadas.size !== GUION.length)
    console.error("Edición especial incompleta. Faltan:", faltan)
}
