import { LoaderCircle } from "lucide-react"

import { KICKER, META, type Phase } from "@/components/times/ui"
import { EXPRESIONES } from "@/lib/expresiones"
import { IDENTIDAD } from "@/lib/mesa"
import type { Moderacion } from "@/lib/synthesis"
import { cn } from "@/lib/utils"

/**
 * El editorial de la moderadora DeepSeek: la cuestión abierta como titular y
 * los acuerdos y desacuerdos en columnas de texto, como en un diario.
 */
export function Opinion({
  phase,
  moderacion,
  model,
}: {
  phase: Phase
  moderacion: Moderacion | null
  model: string
}) {
  const id = IDENTIDAD.deepseek

  return (
    <section
      aria-labelledby="editorial"
      aria-busy={phase === "moderating"}
      className="ink-in-lento flex scroll-mt-6 flex-col gap-4 border-t-[3px] border-double border-ink pt-4"
    >
      <p className={cn(KICKER, "flex flex-wrap items-center justify-between gap-2 text-ink")}>
        <span id="editorial">Editorial</span>
        <span className={META}>
          Por <span style={{ color: id.tinta }}>{id.nombre}</span>, {id.rol.toLowerCase()} ·{" "}
          {model} en local
          {moderacion && <> · {EXPRESIONES[moderacion.expresion]}</>}
        </span>
      </p>

      {moderacion ? (
        <>
          <h2 className="font-headline text-[clamp(2rem,4.4vw,3.5rem)] leading-[1] font-bold tracking-[-0.02em] text-balance text-ink">
            {moderacion.cuestion_abierta || "Sin cuestión abierta"}
          </h2>
          <p className="font-serif text-[13px] text-ink-soft italic">
            La cuestión que, a juicio de la moderadora, sigue abierta tras el debate.
          </p>
          <div className="gap-10 border-t border-ink/50 pt-4 font-serif text-[15.5px] leading-[1.7] text-ink sm:columns-2 sm:[column-rule:1px_solid_color-mix(in_srgb,var(--ink)_35%,transparent)]">
            <Parrafo
              titulo="En qué coinciden"
              items={moderacion.acuerdos}
              vacio="Ningún acuerdo explícito."
            />
            <Parrafo
              titulo="En qué discrepan"
              items={moderacion.desacuerdos}
              vacio="Ningún desacuerdo explícito."
            />
            <p aria-hidden className="pt-1 text-center text-ink-soft">
              ❦
            </p>
          </div>
        </>
      ) : (
        <p className="flex items-start gap-2 font-serif text-[15px] leading-relaxed text-ink-soft italic">
          <LoaderCircle aria-hidden className="mt-1 size-4 shrink-0 animate-spin" />
          DeepSeek está leyendo el debate y redactando su editorial.
        </p>
      )}
    </section>
  )
}

/** Un bloque del editorial: entradilla en versalitas y sus puntos como texto. */
function Parrafo({
  titulo,
  items,
  vacio,
}: {
  titulo: string
  items: string[]
  vacio: string
}) {
  return (
    <div className="mb-4 break-inside-avoid-column">
      <h3 className="font-display text-[13px] font-semibold tracking-[0.16em] text-ink uppercase">
        {titulo}
      </h3>
      {items.length === 0 ? (
        <p className="text-ink-soft italic">{vacio}</p>
      ) : (
        items.map((item, i) => (
          <p key={i} className="indent-4 text-pretty [h3+&]:indent-0">
            {item}
          </p>
        ))
      )}
    </div>
  )
}
