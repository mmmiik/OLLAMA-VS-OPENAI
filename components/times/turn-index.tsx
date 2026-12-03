"use client"

import { useEffect, useRef } from "react"

import { FOCUS, KICKER, META } from "@/components/times/ui"
import { EXPRESIONES } from "@/lib/expresiones"
import { IDENTIDAD, type Turno } from "@/lib/mesa"
import { cn } from "@/lib/utils"

/**
 * Índice de turnos (columna izquierda de la portada): titular corto, extracto y
 * una miniatura con el color del modelo. Pulsar un turno lo muestra.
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
      <h2 id="indice-titulo" className={cn(KICKER, "mb-3 text-ink")}>
        Índice del debate
      </h2>
      <ol
        ref={listRef}
        className="relative flex gap-3 overflow-x-auto pb-2 lg:max-h-[46rem] lg:flex-col lg:gap-0 lg:overflow-x-visible lg:overflow-y-auto lg:pr-1 lg:pb-0"
      >
        {items.map((t, i) => {
          const id = IDENTIDAD[t.modelo]
          const active = i === activeIndex
          return (
            <li
              key={t.n}
              className="w-56 shrink-0 border-ink/80 lg:w-auto lg:border-b lg:last:border-b-0"
            >
              <button
                type="button"
                onClick={() => onSelect(i)}
                aria-current={active ? "true" : undefined}
                className={cn(
                  "group flex w-full items-start gap-3 rounded-sm py-3 text-left transition-colors lg:px-1",
                  active ? "bg-white/70" : "hover:bg-white/50",
                  FOCUS
                )}
                style={active ? { boxShadow: `inset 3px 0 0 ${id.tinta}` } : undefined}
              >
                <span className="min-w-0 flex-1 pl-2">
                  <span
                    className={cn(
                      "block font-display text-[15px] leading-tight font-semibold text-ink",
                      active && "underline underline-offset-4"
                    )}
                  >
                    Turno {t.n} · {id.nombre}
                  </span>
                  <span className="mt-1 line-clamp-3 font-serif text-[12px] leading-snug text-ink-soft">
                    {t.texto}
                  </span>
                </span>
                {/* Miniatura: el color identifica al modelo; el texto, la expresión. */}
                <span
                  aria-hidden
                  className="flex size-14 shrink-0 flex-col items-center justify-center rounded-sm border border-ink/70 neu-inset"
                  style={{ background: `${id.color}26` }}
                >
                  <span
                    className="font-display text-xl leading-none font-bold"
                    style={{ color: id.tinta }}
                  >
                    {id.nombre[0]}
                  </span>
                  <span className="mt-1 max-w-[3.25rem] truncate font-display text-[9px] tracking-wider text-ink uppercase">
                    {EXPRESIONES[t.expresion]}
                  </span>
                </span>
              </button>
            </li>
          )
        })}
        {Array.from({ length: pending }, (_, i) => (
          <li
            key={`p${i}`}
            className="w-56 shrink-0 border-ink/80 py-3 lg:w-auto lg:border-b lg:last:border-b-0"
          >
            <p className={cn(META, "pl-2 text-ink-soft/80")}>
              Turno {items.length + i + 1} · pendiente
            </p>
          </li>
        ))}
      </ol>
    </nav>
  )
}
