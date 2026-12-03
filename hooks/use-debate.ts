"use client"

import { useCallback, useEffect, useRef, useState } from "react"

import type { Phase } from "@/components/times/ui"
import type { Perfiles, Turno } from "@/lib/mesa"
import { moderate, streamTurns } from "@/lib/stream"
import type { Moderacion } from "@/lib/synthesis"

/** En qué fase falló: decide qué repite el botón de reintento. */
type Fallo = "debate" | "moderacion"

export type DebateError = {
  message: string
  retryLabel: string
  /** Fase que se repite al reintentar. */
  fase: Fallo
}

/**
 * El debate real. OpenAI y Mistral debaten en el servidor (/api/turnos, un
 * turno por línea) y, al terminar, DeepSeek modera desde este navegador
 * (Ollama en local) y el servidor valida su conclusión (/api/moderacion).
 *
 * Fases: idle → debating → moderating → done, o error en cualquiera de ellas.
 * Un error en la moderación conserva los turnos: el reintento solo repite la
 * moderación. Detener aborta lo que esté en curso.
 */
export function useDebate() {
  const [phase, setPhase] = useState<Phase>("idle")
  const [turnos, setTurnos] = useState<Turno[]>([])
  const [moderacion, setModeracion] = useState<Moderacion | null>(null)
  const [error, setError] = useState<DebateError | null>(null)
  const [detenido, setDetenido] = useState(false)

  const abortRef = useRef<AbortController | null>(null)
  /** Pregunta y perfiles del debate en curso (para reintentar). */
  const datosRef = useRef<{ pregunta: string; perfiles: Perfiles } | null>(null)

  // Al desmontar, se cancela lo que esté en marcha.
  useEffect(() => () => abortRef.current?.abort(), [])

  const nuevoControlador = useCallback(() => {
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    return controller
  }, [])

  const moderar = useCallback(
    async (lista: Turno[], controller: AbortController) => {
      const datos = datosRef.current
      if (!datos) return
      setPhase("moderating")
      setError(null)
      try {
        const conclusion = await moderate(
          datos.pregunta,
          datos.perfiles,
          lista,
          controller.signal
        )
        if (controller.signal.aborted) return
        setModeracion(conclusion)
        setPhase("done")
      } catch (err) {
        if (controller.signal.aborted) return
        setError({
          message: mensaje(err),
          retryLabel: "Reintentar la moderación",
          fase: "moderacion",
        })
        setPhase("error")
      }
    },
    []
  )

  const debatir = useCallback(async () => {
    const datos = datosRef.current
    if (!datos) return
    const controller = nuevoControlador()
    setPhase("debating")
    setTurnos([])
    setModeracion(null)
    setError(null)
    setDetenido(false)

    const lista: Turno[] = []
    try {
      for await (const turno of streamTurns(
        datos.pregunta,
        datos.perfiles,
        controller.signal
      )) {
        lista.push(turno)
        setTurnos([...lista])
      }
    } catch (err) {
      if (controller.signal.aborted) return
      setError({
        message: mensaje(err),
        retryLabel: "Reintentar el debate",
        fase: "debate",
      })
      setPhase("error")
      return
    }
    await moderar(lista, controller)
  }, [moderar, nuevoControlador])

  /** Lanza un debate nuevo con esta pregunta y estas personalidades. */
  const start = useCallback(
    (pregunta: string, perfiles: Perfiles) => {
      datosRef.current = { pregunta, perfiles }
      void debatir()
    },
    [debatir]
  )

  /** Repite la fase que falló. */
  const retry = useCallback(() => {
    if (error?.fase === "moderacion") void moderar(turnos, nuevoControlador())
    else void debatir()
  }, [error, turnos, moderar, debatir, nuevoControlador])

  /** Detiene lo que esté en curso; lo ya recibido se queda en la página. */
  const stop = useCallback(() => {
    abortRef.current?.abort()
    setDetenido(true)
    setPhase("done")
  }, [])

  /** Vuelve a la portada vacía. */
  const reset = useCallback(() => {
    abortRef.current?.abort()
    datosRef.current = null
    setPhase("idle")
    setTurnos([])
    setModeracion(null)
    setError(null)
    setDetenido(false)
  }, [])

  return { phase, turnos, moderacion, error, detenido, start, retry, stop, reset }
}

function mensaje(err: unknown) {
  return err instanceof Error ? err.message : "Error desconocido."
}
