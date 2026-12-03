import { LoaderCircle } from "lucide-react"

import { SectionTitle } from "@/components/times/section-title"
import { KICKER, META, type Phase } from "@/components/times/ui"
import { EXPRESIONES } from "@/lib/expresiones"
import { IDENTIDAD } from "@/lib/mesa"
import type { Moderacion } from "@/lib/synthesis"
import { cn } from "@/lib/utils"

/**
 * «OPINIÓN»: la conclusión de DeepSeek, como el bloque OPINION de la
 * referencia (gran bloque negro a la izquierda y titular a la derecha).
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
      aria-labelledby="opinion"
      aria-busy={phase === "moderating"}
      className="flex scroll-mt-6 flex-col gap-6"
    >
      <SectionTitle id="opinion">Opinión</SectionTitle>

      <div className="grid gap-6 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:gap-10">
        {/* Bloque negro con la firma de la moderadora */}
        <div className="relative flex min-h-56 flex-col justify-between overflow-hidden rounded-sm bg-ink p-6 text-paper neu-raised md:min-h-80 md:p-8">
          <span
            aria-hidden
            className="font-display text-[9rem] leading-[0.7] font-bold md:text-[13rem]"
            style={{ color: id.color }}
          >
            “
          </span>
          <div className="flex flex-col gap-2">
            <p
              className="self-start rounded-sm px-2 py-0.5 font-display text-[11px] font-semibold tracking-[0.18em] text-ink uppercase"
              style={{ background: id.color }}
            >
              {id.rol}
            </p>
            <p className="font-display text-3xl leading-none font-bold uppercase md:text-4xl">
              {id.nombre}
            </p>
            <p className="font-display text-[11px] tracking-[0.14em] text-paper/80 uppercase">
              {model} · en local con Ollama
            </p>
          </div>
        </div>

        {/* Texto de la conclusión */}
        <div className="flex flex-col gap-5 self-center">
          <p className={cn(KICKER, "text-ink")}>
            Opinión · por {id.nombre}, {id.rol.toLowerCase()}
            {moderacion && <> · {EXPRESIONES[moderacion.expresion]}</>}
          </p>

          {moderacion ? (
            <>
              <div className="flex flex-col gap-1">
                <p className={META}>La cuestión que queda abierta</p>
                <h3 className="font-display text-[clamp(1.6rem,3.4vw,2.6rem)] leading-[1.05] font-bold text-ink uppercase">
                  {moderacion.cuestion_abierta || "—"}
                </h3>
              </div>
              <div className="grid gap-5 border-t border-ink pt-4 sm:grid-cols-2">
                <Lista
                  titulo="Acuerdos"
                  items={moderacion.acuerdos}
                  vacio="Ningún acuerdo explícito."
                />
                <Lista
                  titulo="Desacuerdos"
                  items={moderacion.desacuerdos}
                  vacio="Ningún desacuerdo explícito."
                />
              </div>
            </>
          ) : (
            <p className="flex items-start gap-2 font-serif text-[15px] leading-relaxed text-ink-soft italic">
              {phase === "moderating" && (
                <LoaderCircle aria-hidden className="mt-1 size-4 shrink-0 animate-spin" />
              )}
              {phase === "moderating"
                ? "DeepSeek está leyendo el debate y redactando su opinión. Mientras tanto puedes recorrer las intervenciones."
                : "Cuando termine el debate, la moderadora publicará aquí los acuerdos, los desacuerdos y la cuestión que queda abierta."}
            </p>
          )}
        </div>
      </div>
    </section>
  )
}

function Lista({
  titulo,
  items,
  vacio,
}: {
  titulo: string
  items: string[]
  vacio: string
}) {
  return (
    <div className="flex flex-col gap-2">
      <h4 className="font-display text-[15px] font-semibold tracking-[0.12em] text-ink uppercase">
        {titulo} <span className="text-ink-soft">({items.length})</span>
      </h4>
      {items.length === 0 ? (
        <p className="font-serif text-[13px] text-ink-soft italic">{vacio}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {items.map((item, i) => (
            <li
              key={i}
              className="border-l-2 border-ink pl-3 font-serif text-[13px] leading-snug text-ink"
            >
              {item}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
