"use client"

import { ArrowDown } from "lucide-react"

import { BoopAvatar } from "@/components/times/boop-avatar"
import { FOCUS, KICKER, META, type Phase } from "@/components/times/ui"
import { EXPRESIONES, type Expresion } from "@/lib/expresiones"
import { IDENTIDAD } from "@/lib/mesa"
import type { Moderacion } from "@/lib/synthesis"
import { cn } from "@/lib/utils"

/**
 * Columna derecha de la portada: la moderadora DeepSeek (como las fotos
 * laterales de la referencia) y un aviso que lleva a su conclusión.
 */
export function ModeratorColumn({
  phase,
  moderacion,
  expresion,
  playKey,
  speaking,
  className,
}: {
  phase: Phase
  moderacion: Moderacion | null
  /** Expresión que debe mostrar ahora el avatar de DeepSeek. */
  expresion: Expresion | null
  playKey: string | number | null
  /** DeepSeek es quien habla en el turno visible (edición especial). */
  speaking: boolean
  className?: string
}) {
  const id = IDENTIDAD.deepseek

  const estado = speaking
    ? "Habla"
    : phase === "moderating"
      ? "Moderando…"
      : moderacion
        ? "Conclusión lista"
        : "Escucha"

  return (
    <aside aria-labelledby="moderadora-titulo" className={cn("min-w-0", className)}>
      {/* Pantalla estrecha: foto pequeña a la izquierda; escritorio: apilado */}
      <div className="grid grid-cols-[minmax(0,7.5rem)_minmax(0,1fr)] items-start gap-4 sm:grid-cols-[minmax(0,10rem)_minmax(0,1fr)] lg:flex lg:flex-col lg:items-stretch lg:gap-3">
        <div
          className={cn(
            "rounded-md border-2 bg-paper p-3 neu-inset transition-[border-color,filter,opacity] duration-500"
          )}
          style={{ borderColor: speaking || phase === "moderating" ? id.tinta : "transparent" }}
        >
          <BoopAvatar
            hablante="deepseek"
            expresion={expresion}
            playKey={playKey}
            maxSize={180}
          />
        </div>
        <div className="flex flex-col gap-1">
          <p
            id="moderadora-titulo"
            className="font-display text-xl leading-none font-bold uppercase"
            style={{ color: id.tinta }}
          >
            {id.nombre}
          </p>
          {/* Etiqueta de rol, siempre visible */}
          <p
            className="self-start rounded-sm px-2 py-0.5 font-display text-[11px] font-semibold tracking-[0.18em] text-paper uppercase"
            style={{ background: id.tinta }}
          >
            {id.rol}
          </p>
          <p className="mt-1 font-serif text-[12px] leading-snug text-ink-soft">
            Lee el debate completo en tu ordenador (Ollama) y redacta la
            conclusión: acuerdos, desacuerdos y una cuestión abierta.
          </p>
          <p className={cn(META, "mt-1 flex items-center gap-1.5 text-ink")}>
            <span aria-hidden>{speaking || phase === "moderating" ? "●" : "○"}</span>
            {estado}
            {moderacion && !speaking && (
              <> · {EXPRESIONES[moderacion.expresion]}</>
            )}
          </p>
        </div>
      </div>

      <div className="mt-5 flex flex-col gap-2 border-t border-ink pt-4">
        <p className={cn(KICKER, "text-ink")}>Opinión</p>
        {moderacion ? (
          <>
            <p className="font-display text-[17px] leading-snug font-semibold text-ink">
              {moderacion.acuerdos.length} acuerdos y {moderacion.desacuerdos.length}{" "}
              desacuerdos
            </p>
            <p className="line-clamp-4 font-serif text-[12px] leading-snug text-ink-soft">
              {moderacion.cuestion_abierta}
            </p>
          </>
        ) : (
          <p className="font-serif text-[12px] leading-snug text-ink-soft">
            {phase === "moderating"
              ? "DeepSeek está escribiendo la conclusión. Suele tardar entre 10 y 30 segundos."
              : "La conclusión de la moderadora aparecerá al terminar el debate."}
          </p>
        )}
        <a
          href="#opinion"
          className={cn(
            "mt-1 inline-flex items-center gap-1 self-start font-display text-[12px] tracking-[0.14em] text-ink uppercase underline underline-offset-4 hover:no-underline",
            FOCUS
          )}
        >
          Ir a la opinión <ArrowDown aria-hidden className="size-3.5" />
        </a>
      </div>
    </aside>
  )
}
