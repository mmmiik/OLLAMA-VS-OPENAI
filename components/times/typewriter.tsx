"use client"

import { useEffect, useState } from "react"

import { useReducedMotion } from "@/hooks/use-reduced-motion"

/** Caracteres por fotograma (~60 fps → ~150 caracteres por segundo). */
const STEP = 2.5

/**
 * Texto que «se escribe solo», como un periódico mágico. El lector de pantalla
 * recibe el texto completo de una vez; la animación es solo visual. Con
 * movimiento reducido el texto aparece entero.
 *
 * Usa `key` en el padre para que cada turno empiece desde cero.
 */
export function Typewriter({
  text,
  className,
}: {
  text: string
  className?: string
}) {
  const reduced = useReducedMotion()
  const [shown, setShown] = useState(0)

  useEffect(() => {
    if (reduced) return
    let frame = 0
    let count = 0
    const tick = () => {
      count = Math.min(text.length, count + STEP)
      setShown(Math.floor(count))
      if (count < text.length) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [text, reduced])

  const visible = reduced ? text : text.slice(0, shown)
  const writing = !reduced && shown < text.length

  return (
    <p className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {visible}
        {writing && (
          <span className="ml-0.5 inline-block h-[1em] w-[2px] translate-y-[2px] animate-pulse bg-current" />
        )}
        {/* Reserva el alto del texto completo para que la página no salte. */}
        {writing && <span className="invisible">{text.slice(shown)}</span>}
      </span>
    </p>
  )
}
