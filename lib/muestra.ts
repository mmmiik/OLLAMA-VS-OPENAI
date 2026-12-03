/**
 * Valores de partida de la portada: la pregunta de «Usar pregunta de ejemplo»
 * y las personalidades que vienen elegidas (OpenAI analítica, Mistral escéptica).
 */
import type { Perfiles } from "@/lib/mesa"

export const MUESTRA_PREGUNTA =
  "¿Debería prohibirse el uso de IA en las pruebas prácticas de programación?"

export const MUESTRA_PERFILES: Perfiles = {
  openai: "analitica",
  mistral: "esceptica",
}
