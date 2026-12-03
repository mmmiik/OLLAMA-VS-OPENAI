"use client"

import type { BoopFace } from "boopface/lite"
import { useEffect, useRef, useState } from "react"

import type { Expresion } from "@/lib/expresiones"
import { IDENTIDAD, type Hablante } from "@/lib/mesa"

/**
 * Avatar BoopFace de un modelo. Estilo común (cabeza 3D, ojos oscuros) y
 * rasgos propios de IDENTIDAD (color y forma de la cabeza).
 *
 * Reproduce `expresion` con `avatar.play()` cada vez que cambia `playKey`
 * (el número del turno visible), así que vuelve a reproducirse al avanzar,
 * retroceder o filtrar. Ocupa todo el ancho de su contenedor.
 */
export function BoopAvatar({
  hablante,
  expresion,
  playKey,
  maxSize = 220,
}: {
  hablante: Hablante
  expresion: Expresion | null
  /** Cambia cada vez que hay que (re)producir la expresión. */
  playKey: string | number | null
  maxSize?: number
}) {
  const boxRef = useRef<HTMLDivElement>(null)
  const faceRef = useRef<BoopFace>(null)
  const lastRef = useRef<Expresion | null>(null)
  /** Turno de reproducción vigente (descarta las que ya no tocan). */
  const seqRef = useRef(0)
  /** El avatar ha terminado de dormirse. */
  const asleepRef = useRef(false)
  const [ready, setReady] = useState(false)
  const [size, setSize] = useState(0)
  const { color, redondez } = IDENTIDAD[hablante]

  // BoopFace registra un Web Component y usa `window`: solo en el navegador.
  // Build «lite»: todas las expresiones y la vista 3D, sin skins (la versión
  // completa carga las skins con URLs dinámicas que Turbopack no empaqueta;
  // la identidad de cada modelo va por color y forma de cabeza).
  useEffect(() => {
    let alive = true
    import("boopface/lite").then(() => {
      if (alive) setReady(true)
    })
    return () => {
      alive = false
    }
  }, [])

  // El tamaño sigue al contenedor (columnas de escritorio o pantalla estrecha).
  useEffect(() => {
    const box = boxRef.current
    if (!box) return
    const ro = new ResizeObserver(([entry]) => {
      setSize(Math.round(Math.min(maxSize, entry.contentRect.width)))
    })
    ro.observe(box)
    return () => ro.disconnect()
  }, [maxSize])

  // Rasgos propios: forma de la cabeza y vista 3D.
  useEffect(() => {
    const face = faceRef.current
    if (!ready || !face || !size) return
    face.setView("3d")
    face.setHeadRoundness(redondez)
  }, [ready, size, redondez])

  // Expresión del turno visible.
  useEffect(() => {
    const face = faceRef.current
    if (!ready || !face || !size || !expresion || playKey === null) return
    const seq = ++seqRef.current
    const prev = lastRef.current
    lastRef.current = expresion

    void (async () => {
      try {
        if (expresion === "wake") {
          // «Despertar» solo tiene efecto si el avatar duerme del todo (dormirse
          // tarda ~2 s). Si no lo está, primero se duerme y después despierta.
          if (!asleepRef.current) {
            await face.play("sleep")
            if (seq !== seqRef.current) return
          }
          asleepRef.current = false
          await face.play("wake")
          return
        }
        // Tras dormir, se reinicia antes de cualquier otra expresión.
        if (asleepRef.current || prev === "sleep") face.reset()
        asleepRef.current = false
        await face.play(expresion)
        if (expresion === "sleep" && seq === seqRef.current) asleepRef.current = true
      } catch {
        // Una expresión interrumpida por la siguiente no es un error.
      }
    })()
  }, [ready, size, expresion, playKey])

  return (
    <div ref={boxRef} aria-hidden className="flex w-full justify-center">
      {size > 0 && (
        <boop-face
          ref={faceRef}
          size={String(size)}
          color={color}
          eye-color="#141414"
          auto-sleep="0"
          petting="false"
        />
      )}
    </div>
  )
}
