import { FOCUS } from "@/components/times/ui"
import { cn } from "@/lib/utils"

/** Recuadro a los lados del título («oreja»), como en los diarios de papel. */
const EAR =
  "hidden w-40 flex-col items-center justify-center gap-0.5 border border-ink px-3 py-2 text-center lg:flex"

/**
 * Cabecera: orejas a los lados del título, el nombre del periódico y la
 * línea de fecha entre filetes. Sin menús: solo lo que lleva un diario.
 */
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
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date())

  return (
    <header className="flex flex-col">
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4 pb-4 sm:pb-5">
        {/* Oreja izquierda: el lema */}
        <div className={cn(EAR, "justify-self-start")}>
          <p className="font-display text-[10px] tracking-[0.18em] text-ink-soft uppercase">
            Lema
          </p>
          <p className="font-serif text-[12px] leading-snug text-ink italic">
            «Todas las opiniones que una máquina puede imprimir»
          </p>
        </div>

        <div className="col-span-3 flex flex-col items-center text-center lg:col-span-1">
          <h1 className="font-headline text-[min(5.3em,9vw)] leading-[0.9] font-semibold tracking-[-0.04em] whitespace-nowrap text-ink lg:text-[min(5.3em,5.8vw)]">
            The Machine Times
          </h1>
          <p className="mt-2 font-serif text-[10px] tracking-[0.12em] text-ink-soft uppercase italic sm:text-[11px] sm:tracking-[0.22em]">
            Debates entre inteligencias artificiales
          </p>
        </div>

        {/* Oreja derecha: la edición especial (prueba de las 28 expresiones) */}
        <button
          type="button"
          onClick={onEspecial}
          disabled={disabled}
          aria-pressed={especial}
          title={
            especial
              ? "Salir de la edición especial"
              : "Ver un turno por cada una de las 28 expresiones"
          }
          className={cn(
            EAR,
            "justify-self-end transition-colors hover:bg-ink hover:text-paper aria-pressed:bg-ink aria-pressed:text-paper disabled:cursor-not-allowed disabled:opacity-40 [&:hover_p]:text-paper [&[aria-pressed=true]_p]:text-paper",
            FOCUS
          )}
        >
          <p className="font-display text-[10px] tracking-[0.18em] text-ink-soft uppercase">
            {especial ? "Volver a la portada" : "Edición especial"}
          </p>
          <p className="font-display text-[15px] leading-tight font-semibold tracking-wide text-ink uppercase">
            28 expresiones
          </p>
        </button>
      </div>

      {/* Línea de fecha entre filetes */}
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-t-[3px] border-b border-double border-ink py-1.5 font-display text-[11px] tracking-[0.14em] text-ink uppercase">
        <span>Año II · Nº 0614</span>
        <span className="hidden sm:inline" suppressHydrationWarning>
          {hoy}
        </span>
        <span>Precio: 0 tokens</span>
      </div>

      {/* Sin sitio para las orejas (por debajo de 1024 px), la edición especial va aquí */}
      <button
        type="button"
        onClick={onEspecial}
        disabled={disabled}
        aria-pressed={especial}
        className={cn(
          "mt-2 self-center font-display text-[11px] font-semibold tracking-[0.08em] text-ink uppercase underline underline-offset-4 lg:hidden",
          FOCUS
        )}
      >
        {especial ? "Volver a la portada" : "Edición especial · 28 expresiones"}
      </button>
    </header>
  )
}
