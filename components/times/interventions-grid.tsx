import { SectionTitle } from "@/components/times/section-title"
import { FOCUS, META } from "@/components/times/ui"
import { EXPRESIONES } from "@/lib/expresiones"
import { IDENTIDAD, type Turno } from "@/lib/mesa"
import { PERSONALITIES } from "@/lib/personalities"
import { cn } from "@/lib/utils"

/**
 * «LAS INTERVENCIONES»: rejilla de 4 columnas con todas las intervenciones,
 * como la sección WORLD NEWS de la referencia. Pulsar una la abre en portada.
 */
export function InterventionsGrid({
  turnos,
  activeN,
  onOpen,
}: {
  turnos: Turno[]
  /** Número del turno visible en portada. */
  activeN: number | null
  onOpen: (n: number) => void
}) {
  return (
    <section aria-labelledby="intervenciones" className="flex flex-col gap-5">
      <SectionTitle id="intervenciones" link={{ href: "#portada", label: "Ver en portada" }}>
        Las intervenciones
      </SectionTitle>

      {turnos.length === 0 ? (
        <p className="py-6 text-center font-serif text-[14px] text-ink-soft italic">
          Aquí aparecerán todas las intervenciones del debate.
        </p>
      ) : (
        <ul className="grid gap-x-0 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
          {turnos.map((t) => {
            const id = IDENTIDAD[t.modelo]
            const active = t.n === activeN
            return (
              <li
                key={t.n}
                className="border-ink/80 sm:px-4 lg:[&:not(:nth-child(4n+1))]:border-l"
              >
                <button
                  type="button"
                  onClick={() => onOpen(t.n)}
                  aria-current={active ? "true" : undefined}
                  className={cn(
                    "group flex w-full flex-col gap-2 rounded-sm text-left",
                    FOCUS
                  )}
                >
                  {/* «Foto» de la noticia: color del modelo y expresión elegida */}
                  <span
                    aria-hidden
                    className="flex aspect-[5/2] w-full flex-col sm:aspect-[4/3] justify-between rounded-sm border border-ink/70 p-3 neu-inset transition group-hover:brightness-105"
                    style={{
                      background: `linear-gradient(160deg, ${id.color}40, ${id.color}14)`,
                      outline: active ? `3px solid ${id.tinta}` : undefined,
                      outlineOffset: 2,
                    }}
                  >
                    <span
                      className="font-display text-5xl leading-none font-bold"
                      style={{ color: id.tinta }}
                    >
                      “
                    </span>
                    <span className="self-end rounded-sm bg-paper/85 px-2 py-0.5 font-display text-[11px] tracking-[0.12em] text-ink uppercase">
                      {EXPRESIONES[t.expresion]}
                    </span>
                  </span>
                  <span className="font-display text-[19px] leading-tight font-semibold text-ink group-hover:underline group-hover:underline-offset-4">
                    Turno {t.n}: habla {id.nombre}
                  </span>
                  <span className="line-clamp-4 font-serif text-[13px] leading-snug text-ink-soft">
                    {t.texto}
                  </span>
                  <span className={META}>
                    {t.personalidad ? PERSONALITIES[t.personalidad].nombre : id.rol}
                    {" · "}Ronda {t.ronda}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
