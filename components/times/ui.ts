/** Clases compartidas de THE MACHINE TIMES (periódico + toques neumórficos). */

import type { Seat } from "@/lib/mesa"

export type Filter = "todos" | Seat
export type Phase = "idle" | "debating" | "moderating" | "done" | "error"

/** Foco de teclado visible en todos los controles. */
export const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-paper"

/**
 * Botón de papel en relieve (como el SUBSCRIBE de la referencia, gofrado).
 * Pulsado: hundido. Desactivado: plano, sin relieve y con tinta tenue.
 */
export const BTN = `inline-flex h-10 items-center justify-center gap-2 rounded-md border border-ink/70 bg-paper px-4 font-display text-[12px] font-semibold tracking-[0.08em] text-ink uppercase neu-raised transition-[box-shadow,background-color] hover:bg-[#f2ead8] active:neu-pressed disabled:cursor-not-allowed disabled:border-ink/20 disabled:bg-transparent disabled:text-ink/40 disabled:shadow-none ${FOCUS}`

/** Botón principal: tinta negra. */
export const BTN_PRIMARY = `inline-flex h-11 items-center justify-center gap-2 rounded-md border border-ink bg-ink px-6 font-display text-[13px] font-semibold tracking-[0.08em] text-paper uppercase neu-raised transition hover:bg-black active:translate-y-px disabled:cursor-not-allowed disabled:border-ink/20 disabled:bg-transparent disabled:text-ink/40 disabled:shadow-none ${FOCUS}`

/** Pastilla de dos estados (filtros). Activa: hundida y entintada. */
export const PILL = `inline-flex h-9 items-center justify-center gap-2 rounded-full border border-ink/60 bg-paper px-4 font-display text-[11px] font-semibold tracking-[0.08em] text-ink uppercase neu-raised transition hover:bg-[#f2ead8] aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-paper aria-pressed:neu-pressed ${FOCUS}`

/** Antetítulo / etiqueta de sección (como «LIFESTYLE» en la referencia). */
export const KICKER =
  "font-display text-[11px] font-bold tracking-[0.12em] uppercase"

/** Metadatos pequeños (como «BY LUCAS · JULY 23, 2019»). */
export const META =
  "font-display text-[10.5px] font-medium tracking-[0.08em] text-ink-soft uppercase"
