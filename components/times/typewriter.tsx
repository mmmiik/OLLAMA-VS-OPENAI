"use client"

import { useEffect, useRef, useState } from "react"

import { useReducedMotion } from "@/hooks/use-reduced-motion"

/** Velocidad de escritura, a ritmo de lectura (caracteres por segundo). */
const CPS = 55

/**
 * Texto que «se escribe solo», como un periódico mágico. El lector de pantalla
 * recibe el texto completo de una vez; la animación es solo visual. Con
 * movimiento reducido, o con `animate` a false, el texto aparece entero.
 *
 * `onDone` avisa cuando el texto está completo (al momento si no se anima).
 * Usa `key` en el padre para que cada turno empiece desde cero.
 */
export function Typewriter({
  text,
  animate = true,
  onDone,
  className,
}: {
  text: string
  animate?: boolean
  onDone?: () => void
  className?: string
}) {
  const reduced = useReducedMotion()
  const escribe = animate && !reduced
  const [shown, setShown] = useState(0)
  const doneRef = useRef(onDone)
  useEffect(() => {
    doneRef.current = onDone
  }, [onDone])

  useEffect(() => {
    if (!escribe) {
      const id = setTimeout(() => doneRef.current?.(), 0)
      return () => clearTimeout(id)
    }
    let frame = 0
    const t0 = performance.now()
    const tick = (now: number) => {
      const count = Math.min(text.length, Math.floor(((now - t0) / 1000) * CPS))
      setShown(count)
      if (count < text.length) frame = requestAnimationFrame(tick)
      else doneRef.current?.()
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [text, escribe])

  const writing = escribe && shown < text.length
  const visible = writing ? text.slice(0, shown) : text

  return (
    <p className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {visible}
        {writing && (
          <span className="ml-0.5 inline-block h-[1em] w-[2px] translate-y-[2px] animate-pulse bg-current" />
        )}
      </span>
    </p>
  )
}
