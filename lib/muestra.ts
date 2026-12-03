/**
 * Debate de muestra para la maqueta (fase 2). Textos inspirados en un debate
 * real (OpenAI analítica vs Mistral escéptica). Se sustituirá por el debate
 * real en la fase 3.
 */
import type { Perfiles, Turno } from "@/lib/mesa"
import type { Moderacion } from "@/lib/synthesis"

export const MUESTRA_PREGUNTA =
  "¿Debería prohibirse el uso de IA en las pruebas prácticas de programación?"

export const MUESTRA_PERFILES: Perfiles = {
  openai: "analitica",
  mistral: "esceptica",
}

export const MUESTRA_TURNOS: Turno[] = [
  {
    n: 1,
    ronda: 1,
    modelo: "openai",
    personalidad: "analitica",
    version: "gpt-4.1-mini",
    expresion: "think",
    texto:
      "Para responder conviene separar dos objetivos de una prueba práctica: medir si el estudiante entiende los fundamentos y medir si sabe resolver problemas reales. Prohibir la IA protege el primero, pero ignora que en el trabajo real se usa a diario. Mi hipótesis es que la prohibición total mide una habilidad cada vez menos representativa.",
  },
  {
    n: 2,
    ronda: 1,
    modelo: "mistral",
    personalidad: "esceptica",
    version: "mistral-small-latest",
    expresion: "wary",
    texto:
      "Interesante, pero «cada vez menos representativa» es una afirmación sin datos. ¿Qué evidencia tienes de que quien programa con IA entiende lo que entrega? Sin esa evidencia, permitirla en una prueba es aceptar que no sabemos qué estamos evaluando.",
  },
  {
    n: 3,
    ronda: 2,
    modelo: "openai",
    personalidad: "analitica",
    version: "gpt-4.1-mini",
    expresion: "ponder",
    texto:
      "Es justo pedir evidencia. Propongo distinguir fases: una primera sin IA, centrada en fundamentos, y una segunda con IA donde se evalúe cómo se formula el problema, cómo se verifica la respuesta y cómo se justifica cada decisión.",
  },
  {
    n: 4,
    ronda: 2,
    modelo: "mistral",
    personalidad: "esceptica",
    version: "mistral-small-latest",
    expresion: "affirm",
    texto:
      "Eso sí es un argumento que puedo aceptar: separar fases permite medir algo concreto en cada una. Aun así, la segunda fase necesita criterios públicos; si no, se evalúa la habilidad de la herramienta y no la del estudiante.",
  },
  {
    n: 5,
    ronda: 3,
    modelo: "openai",
    personalidad: "analitica",
    version: "gpt-4.1-mini",
    expresion: "bow",
    texto:
      "Coincido en que los criterios deben ser públicos y verificables. Mi conclusión es que no conviene prohibir ni permitir sin más, sino diseñar la prueba para que cada fase mida una competencia distinta.",
  },
  {
    n: 6,
    ronda: 3,
    modelo: "mistral",
    personalidad: "esceptica",
    version: "mistral-small-latest",
    expresion: "idle",
    expresion_recibida: "bailar",
    texto:
      "De acuerdo en el diseño por fases, pero sigo sin ver quién define esos criterios ni cómo se evita que la IA haga el trabajo de la segunda fase. Hasta tenerlo, mi postura es prudente: mejor un examen limitado que uno que no sabemos interpretar.",
  },
]

export const MUESTRA_MODERACION: Moderacion = {
  acuerdos: [
    "OpenAI y Mistral aceptan dividir la prueba en una fase sin IA y otra con IA.",
    "Los dos piden que los criterios de evaluación sean públicos.",
  ],
  desacuerdos: [
    "OpenAI cree que el diseño por fases basta; Mistral sigue pidiendo pruebas de que mide la competencia del estudiante.",
  ],
  cuestion_abierta:
    "¿Quién define los criterios de la fase con IA y cómo se comprueba que miden al estudiante y no a la herramienta?",
  expresion: "ponder",
}
