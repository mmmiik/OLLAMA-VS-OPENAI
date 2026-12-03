"use client"

import { useEffect, useRef } from "react"

import { FOCUS, KICKER, META } from "@/components/times/ui"
import { EXPRESIONES } from "@/lib/expresiones"
import { IDENTIDAD, type Turno } from "@/lib/mesa"
import { cn } from "@/lib/utils"

/**
 * Índice de turnos (columna izquierda de la portada), como el sumario de un
 * diario: quién habla y el titular de su argumento. Pulsar un turno lo muestra.
 */
export function TurnIndex({
  items,
  activeIndex,
  expected,
  onSelect,
  className,
}: {
  items: Turno[]
  activeIndex: number
  /** Turnos que habrá cuando termine (para los huecos pendientes). */
  expected: number
  onSelect: (i: number) => void
  className?: string
}) {
  const pending = Math.max(0, expected - items.length)
  const listRef = useRef<HTMLOListElement>(null)

  // Mantiene visible el turno activo dentro de la lista (sin mover la página).
  useEffect(() => {
    const list = listRef.current
    const item = list?.children[activeIndex] as HTMLElement | undefined
    if (!list || !item) return
    const horizontal = list.scrollWidth > list.clientWidth
    // La lista es `relative`: offsetLeft/offsetTop ya son relativos a ella.
    if (horizontal) {
      list.scrollTo({ left: item.offsetLeft - 8, behavior: "smooth" })
    } else if (list.scrollHeight > list.clientHeight) {
      list.scrollTo({ top: item.offsetTop - 8, behavior: "smooth" })
    }
  }, [activeIndex, items.length])

  return (
    <nav aria-labelledby="indice-titulo" className={cn("min-w-0", className)}>
      <h2
        id="indice-titulo"
        className={cn(KICKER, "mb-1 border-b-[3px] border-double border-ink pb-1.5 text-ink")}
      >
        En esta edición
      </h2>
      <ol
        ref={listRef}
        className="relative flex gap-4 overflow-x-auto pb-2 lg:max-h-[46rem] lg:flex-col lg:gap-0 lg:overflow-x-visible lg:overflow-y-auto lg:pr-1 lg:pb-0"
      >
        {items.map((t, i) => {
          const id = IDENTIDAD[t.modelo]
          const active = i === activeIndex
          return (
            <li
              key={t.n}
              className="ink-in w-52 shrink-0 border-ink/40 lg:w-auto lg:border-b lg:last:border-b-0"
            >
              <button
                type="button"
                onClick={() => onSelect(i)}
                aria-current={active ? "true" : undefined}
                className={cn(
                  "flex w-full items-start gap-3 rounded-sm py-2.5 pr-1 pl-2 text-left transition-colors",
                  active ? "bg-ink/[0.06]" : "hover:bg-ink/[0.04]",
                  FOCUS
                )}
                style={{ boxShadow: `inset 2px 0 0 ${active ? id.tinta : "transparent"}` }}
              >
                {/* Número del turno, grande, como en un sumario */}
                <span
                  aria-hidden
                  className="w-7 shrink-0 text-right font-headline text-[30px] leading-[0.85] font-bold tabular-nums lining-nums"
                  style={{ color: active ? id.tinta : "var(--ink)" }}
                >
                  {t.n}
                </span>
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className={META}>
                    <span className="sr-only">Turno {t.n}: </span>
                    <span style={{ color: id.tinta }}>{id.nombre}</span>
                    <span className="sr-only">, expresión {EXPRESIONES[t.expresion]}</span>
                  </span>
                  {/* Titular del argumento (lo elige el modelo); si falta, el gesto */}
                  <span
                    className={cn(
                      "font-headline text-[18px] leading-[1.1] font-semibold tracking-[-0.01em] text-ink",
                      active && "underline decoration-1 underline-offset-4"
                    )}
                  >
                    {t.titulo ?? EXPRESIONES[t.expresion]}
                  </span>
                </span>
              </button>
            </li>
          )
        })}
        {Array.from({ length: pending }, (_, i) => (
          <li
            key={`p${i}`}
            className="w-52 shrink-0 border-ink/40 py-2.5 pl-2 lg:w-auto lg:border-b lg:border-dotted lg:last:border-b-0"
          >
            <p className={cn(META, "flex items-baseline gap-3 text-ink-soft/70")}>
              <span className="w-7 text-right font-headline text-[24px] leading-none font-bold lining-nums">
                {items.length + i + 1}
              </span>
              por imprimir
            </p>
          </li>
        ))}
      </ol>
    </nav>
  )
}
