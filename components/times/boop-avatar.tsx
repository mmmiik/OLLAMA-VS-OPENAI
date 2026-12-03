"use client"

import type { BoopFace } from "boopface/lite"
import { useEffect, useRef, useState } from "react"

import { vestir } from "@/components/times/accesorios"
import type { Expresion } from "@/lib/expresiones"
import { IDENTIDAD, type Hablante } from "@/lib/mesa"

/**
 * BoopFace completo (con skins), copiado a public/ por scripts/copy-boopface.mjs.
 * Se carga sin pasar por Turbopack, que no sabe empaquetar el import() dinámico
 * con el que BoopFace descarga el código de las skins.
 */
const BOOPFACE_URL = "/vendor/boopface/boopface.js"

/** Skin «Patterns · Halftone»: la trama de puntos de una foto de periódico. */
const SKIN_TRAMA = "1715"

/**
 * Avatar BoopFace de un modelo. Estilo común (cabeza 3D con la skin de trama
 * de imprenta) y rasgos propios de IDENTIDAD (tono y forma de la cabeza).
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
  const { color, redondez, filtro } = IDENTIDAD[hablante]

  // BoopFace registra un Web Component y usa `window`: solo en el navegador.
  useEffect(() => {
    let alive = true
    const url = BOOPFACE_URL
    import(/* webpackIgnore: true */ url).then(() => {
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

  // Accesorio (chistera, monóculo o pajarita). Si BoopFace reconstruye la
  // cabeza y lo quita, se vuelve a poner: el observador lo ve al momento y la
  // comprobación periódica cubre las capas 3D (un shadow DOM anidado que el
  // observador no alcanza).
  useEffect(() => {
    const face = faceRef.current
    const root = face?.shadowRoot
    if (!ready || !face || !root || !size) return
    const poner = () => vestir(face, hablante)
    poner()
    const mo = new MutationObserver(poner)
    mo.observe(root, { childList: true, subtree: true })
    const id = setInterval(poner, 800)
    return () => {
      mo.disconnect()
      clearInterval(id)
    }
  }, [ready, size, hablante])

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
    <div
      ref={boxRef}
      aria-hidden
      className="flex w-full justify-center"
      style={{ filter: filtro }}
    >
      {size > 0 && (
        <boop-face
          ref={faceRef}
          size={String(size)}
          skin={SKIN_TRAMA}
          color={color}
          eye-color="#141414"
          auto-sleep="0"
          petting="false"
        />
      )}
    </div>
  )
}
