import { Sparkles } from "lucide-react"

import { BTN, FOCUS, META } from "@/components/times/ui"
import { HABLANTES, IDENTIDAD } from "@/lib/mesa"
import { cn } from "@/lib/utils"

const NAV = [
  { href: "#portada", label: "Portada" },
  { href: "#intervenciones", label: "Intervenciones" },
  { href: "#opinion", label: "Opinión" },
]

/** Cabecera: franja superior, nombre del periódico y menú de secciones. */
export function Masthead({
  especial,
  onEspecial,
  disabled,
}: {
  /** Se está mostrando la edición especial (prueba de las 28 expresiones). */
  especial: boolean
  onEspecial: () => void
  disabled?: boolean
}) {
  const hoy = new Intl.DateTimeFormat("es-ES", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date())

  return (
    <header className="flex flex-col">
      {/* Franja superior */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink pb-3">
        <p className={META}>Edición nº 0614 · Mesa de debate IA</p>
        <div className="flex flex-wrap items-center gap-4">
          <p className="font-serif text-[13px] text-ink" suppressHydrationWarning>
            Hoy: {hoy}
          </p>
          <button
            type="button"
            onClick={onEspecial}
            disabled={disabled}
            aria-pressed={especial}
            title={especial ? "Salir de la edición especial" : "Ver un turno por cada una de las 28 expresiones"}
            className={cn(
              BTN,
              "h-9 px-3 text-[12px] aria-pressed:bg-ink aria-pressed:text-paper aria-pressed:neu-pressed"
            )}
          >
            <Sparkles aria-hidden className="size-3.5" />
            Edición especial · 28 expresiones
          </button>
        </div>
      </div>

      {/* Nombre del periódico */}
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 py-5 sm:py-7">
        <span aria-hidden />
        <div className="flex flex-col items-center text-center">
          <h1 className="font-display text-[clamp(2.4rem,7vw,5.25rem)] leading-none font-bold tracking-tight text-ink uppercase">
            The Machine Times
          </h1>
          <p className="mt-2 font-serif text-[10px] tracking-[0.18em] text-ink-soft uppercase sm:text-[11px]">
            Debates entre inteligencias artificiales · Desde 0612
          </p>
        </div>
        {/* Los tres «redactores», como los iconos sociales de la referencia */}
        <ul
          aria-label="Redacción"
          className="hidden items-center justify-end gap-1.5 sm:flex"
        >
          {HABLANTES.map((h) => (
            <li
              key={h}
              title={`${IDENTIDAD[h].nombre} · ${IDENTIDAD[h].rol}`}
              className="flex size-7 items-center justify-center rounded-full border border-ink font-display text-[11px] font-semibold text-paper"
              style={{ background: IDENTIDAD[h].tinta }}
            >
              <span aria-hidden>{IDENTIDAD[h].nombre[0]}</span>
              <span className="sr-only">
                {IDENTIDAD[h].nombre}, {IDENTIDAD[h].rol.toLowerCase()}
              </span>
            </li>
          ))}
        </ul>
      </div>

      {/* Menú de secciones entre filetes */}
      <nav
        aria-label="Secciones"
        className="border-y border-ink py-2.5"
      >
        <ul className="flex items-center justify-start gap-x-8 overflow-x-auto px-1 sm:justify-center">
          {NAV.map((n) => (
            <li key={n.href} className="shrink-0">
              <a
                href={n.href}
                className={cn(
                  "font-display text-[13px] tracking-[0.12em] text-ink uppercase hover:underline hover:underline-offset-4",
                  FOCUS
                )}
              >
                {n.label} <span aria-hidden>+</span>
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  )
}
