"use client"

import { BoopAvatar } from "@/components/times/boop-avatar"
import { FOCUS, KICKER, META, type Phase } from "@/components/times/ui"
import { EXPRESIONES, type Expresion } from "@/lib/expresiones"
import { HABLANTES, IDENTIDAD, type Hablante, type Perfiles, type Seat, type Turno } from "@/lib/mesa"
import type { Moderacion } from "@/lib/synthesis"
import {
  PERSONALITIES,
  PERSONALITY_IDS,
  type PersonalityId,
} from "@/lib/personalities"
import { cn } from "@/lib/utils"

/**
 * Columna derecha de la portada: las fotos de los tres participantes, como las
 * de un periódico. Cada avatar muestra el gesto de su última intervención
 * (hasta el turno visible); el de la moderadora, el de su conclusión.
 */
export function Participants({
  phase,
  turnos,
  index,
  perfiles,
  onPerfil,
  editable,
  moderacion,
  fijo,
  escribiendo,
  className,
}: {
  /** Quién está pensando el siguiente turno: su avatar pone gesto de pensar. */
  escribiendo: Hablante | null
  /** En pantalla estrecha, tira fija arriba y compacta mientras se lee. */
  fijo: boolean
  phase: Phase
  /** Turnos de la conversación (ya filtrados) y el visible. */
  turnos: Turno[]
  index: number
  perfiles: Perfiles
  onPerfil: (seat: Seat, v: PersonalityId) => void
  /** Antes de imprimir: se puede elegir la personalidad. */
  editable: boolean
  moderacion: Moderacion | null
  className?: string
}) {
  const actual = index >= 0 ? turnos[index] : null

  /** Última intervención de cada hablante hasta el turno visible. */
  function ultimo(h: Hablante): Turno | null {
    for (let i = index; i >= 0; i--) if (turnos[i]?.modelo === h) return turnos[i]
    return null
  }

  return (
    <aside aria-labelledby="participantes-titulo" className={cn("min-w-0", className)}>
      <h2
        id="participantes-titulo"
        className={cn(
          KICKER,
          "mb-3 border-b-[3px] border-double border-ink pb-1.5 text-ink",
          fijo && "max-lg:sr-only"
        )}
      >
        En la mesa
      </h2>
      <ul className="grid grid-cols-3 gap-3 lg:grid-cols-1 lg:gap-5">
        {HABLANTES.map((h) => {
          const t = ultimo(h)
          // DeepSeek: mientras modera, espera en bucle; después, el gesto de
          // su conclusión. En la edición especial habla en sus propios turnos.
          const moderando = h === "deepseek" && !t && phase === "moderating"
          const conclusion = h === "deepseek" && !t ? moderacion : null
          const teclea = escribiendo === h
          return (
            <li key={h} className="min-w-0">
              <Foto
                hablante={h}
                expresion={
                  teclea
                    ? "think"
                    : moderando
                    ? "waiting-wave"
                    : (t?.expresion ?? conclusion?.expresion ?? null)
                }
                playKey={
                  teclea
                    ? `piensa-${index}`
                    : moderando
                      ? "moderando"
                      : t
                        ? t.n
                        : conclusion
                          ? "conclusion"
                          : null
                }
                habla={
                  escribiendo
                    ? teclea
                    : phase === "moderating"
                      ? h === "deepseek"
                      : actual?.modelo === h
                }
                estado={
                  teclea
                    ? "Pensando…"
                    : escribiendo && h !== "deepseek"
                      ? "Escucha"
                      : estado(h, actual, phase, moderacion)
                }
                perfil={h === "deepseek" ? null : perfiles[h]}
                onPerfil={h === "deepseek" ? undefined : (v) => onPerfil(h, v)}
                editable={editable}
                moderacion={h === "deepseek" ? moderacion : null}
                compacto={fijo}
              />
            </li>
          )
        })}
      </ul>
    </aside>
  )
}

function estado(h: Hablante, actual: Turno | null, phase: Phase, moderacion: Moderacion | null) {
  if (h === "deepseek" && phase === "moderating") return "Moderando…"
  if (actual?.modelo === h && phase !== "moderating") return "Habla"
  if (h === "deepseek" && moderacion) return "Conclusión lista"
  return actual ? "Escucha" : "Preparado"
}

/** Una foto de prensa: marco, avatar y pie con nombre, papel, estado y gesto. */
function Foto({
  hablante,
  expresion,
  playKey,
  habla,
  estado,
  perfil,
  onPerfil,
  editable,
  moderacion,
  compacto,
}: {
  compacto: boolean
  hablante: Hablante
  expresion: Expresion | null
  playKey: string | number | null
  habla: boolean
  estado: string
  perfil: PersonalityId | null
  onPerfil?: (v: PersonalityId) => void
  editable: boolean
  moderacion: Moderacion | null
}) {
  const id = IDENTIDAD[hablante]
  const selectId = `personalidad-${hablante}`

  return (
    <figure className="flex flex-col gap-3">
      <div
        className="relative overflow-hidden border bg-paper p-2 pt-4 outline outline-1 outline-offset-2 neu-inset transition-[outline-color,border-color] duration-500 lg:p-3 lg:pt-6"
        style={{
          borderColor: habla ? id.tinta : "var(--ink)",
          outlineColor: habla ? id.tinta : "transparent",
        }}
      >
        {/* Foto «viva», como en El Profeta: se mece despacio dentro del marco */}
        <div className="foto-viva">
          <BoopAvatar hablante={hablante} expresion={expresion} playKey={playKey} maxSize={150} />
        </div>
        <div aria-hidden className="foto-grano" />
      </div>
      <figcaption className="flex min-w-0 flex-col gap-0.5">
        <p className="flex flex-wrap items-baseline justify-between gap-x-2">
          <span
            className="font-display text-[15px] leading-none font-bold uppercase lg:text-xl"
            style={{ color: id.tinta }}
          >
            {id.nombre}
          </span>
          {/* Estado: no depende de la animación (movimiento reducido) */}
          <span className={cn(META, "inline-flex items-center gap-1.5", habla && "font-semibold text-ink")}>
            <span
              aria-hidden
              className="inline-block size-1.5 rounded-full border border-current"
              style={habla ? { background: "currentColor" } : undefined}
            />
            {estado}
          </span>
        </p>
        {editable && perfil && onPerfil ? (
          <>
            <label htmlFor={selectId} className="sr-only">
              Personalidad de {id.nombre}
            </label>
            <select
              id={selectId}
              value={perfil}
              onChange={(e) => onPerfil(e.target.value as PersonalityId)}
              aria-describedby={`${selectId}-desc`}
              className={cn(
                "mt-2 mb-2 h-8 w-full cursor-pointer rounded-sm border border-ink/60 bg-paper px-1.5 font-display text-[12px] tracking-wide text-ink uppercase neu-raised",
                FOCUS
              )}
            >
              {PERSONALITY_IDS.map((pid) => (
                <option key={pid} value={pid}>
                  {PERSONALITIES[pid].nombre}
                </option>
              ))}
            </select>
            <p
              id={`${selectId}-desc`}
              aria-live="polite"
              className="hidden font-serif text-[11px] leading-snug text-ink-soft lg:block"
            >
              {PERSONALITIES[perfil].descripcion}
            </p>
          </>
        ) : (
          <p
            className={cn(
              "font-serif text-[11.5px] leading-snug text-ink-soft italic",
              compacto && "max-lg:hidden"
            )}
          >
            {perfil ? PERSONALITIES[perfil].nombre : id.rol}
            {expresion && <> · gesto: {EXPRESIONES[expresion].toLowerCase()}</>}
          </p>
        )}
        {moderacion && (
          <a
            href="#editorial"
            className={cn(
              "mt-1 hidden font-serif text-[12px] text-ink underline underline-offset-4 hover:no-underline lg:block",
              FOCUS
            )}
          >
            {contar(moderacion.acuerdos.length, "acuerdo", "acuerdos")} y{" "}
            {contar(moderacion.desacuerdos.length, "desacuerdo", "desacuerdos")}: su
            editorial, más abajo
          </a>
        )}
      </figcaption>
    </figure>
  )
}

function contar(n: number, uno: string, varios: string) {
  return `${n} ${n === 1 ? uno : varios}`
}
