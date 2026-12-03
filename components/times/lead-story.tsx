"use client"

import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  Pause,
  Play,
  RotateCcw,
  Square,
} from "lucide-react"

import { BoopAvatar } from "@/components/times/boop-avatar"
import { Typewriter } from "@/components/times/typewriter"
import {
  BTN,
  BTN_PRIMARY,
  FOCUS,
  KICKER,
  META,
  PILL,
  type Filter,
  type Phase,
} from "@/components/times/ui"
import { EXPRESIONES } from "@/lib/expresiones"
import {
  IDENTIDAD,
  MAX_QUESTION,
  ROUNDS,
  SEATS,
  type Perfiles,
  type Seat,
  type Turno,
} from "@/lib/mesa"
import {
  PERSONALITIES,
  PERSONALITY_IDS,
  type PersonalityId,
} from "@/lib/personalities"
import { cn } from "@/lib/utils"

export type LeadStoryProps = {
  phase: Phase
  /** Se está mostrando la edición especial (prueba de expresiones). */
  especial: boolean
  /** Pregunta del debate en curso (titular). null = aún no se ha lanzado. */
  titular: string | null
  // Formulario (solo en fase idle)
  pregunta: string
  onPregunta: (v: string) => void
  onEjemplo: () => void
  perfiles: Perfiles
  onPerfil: (seat: Seat, v: PersonalityId) => void
  onSubmit: () => void
  onNuevo: () => void
  onStop: () => void
  // Estado y errores
  status: string
  error: { message: string; retryLabel: string } | null
  onRetry: () => void
  // Turno visible y navegación
  turno: Turno | null
  index: number
  count: number
  expected: number
  filter: Filter
  onFilter: (f: Filter) => void
  onPrev: () => void
  onNext: () => void
  playing: boolean
  onTogglePlay: () => void
  /** Siguen llegando intervenciones. */
  waiting: boolean
}

/** Pieza principal de la portada (columna central). */
export function LeadStory(p: LeadStoryProps) {
  const busy = p.phase === "debating" || p.phase === "moderating"
  const editing = p.phase === "idle" && !p.especial
  const onlySpaces = p.pregunta.length > 0 && !p.pregunta.trim()
  const canSubmit = !!p.pregunta.trim() && !busy
  const canPrev = p.index > 0
  const canNext = p.index < p.count - 1
  const canPlay = p.count > 1 || p.waiting
  const speaker = p.turno ? IDENTIDAD[p.turno.modelo] : null

  function onKeyDown(e: React.KeyboardEvent) {
    // Las flechas cambian de turno, salvo dentro de campos de texto o selectores.
    const tag = (e.target as HTMLElement).tagName
    if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return
    if (e.key === "ArrowLeft" && canPrev) {
      e.preventDefault()
      p.onPrev()
    } else if (e.key === "ArrowRight" && canNext) {
      e.preventDefault()
      p.onNext()
    }
  }

  return (
    <article
      aria-labelledby="titular"
      onKeyDown={onKeyDown}
      className="flex min-w-0 flex-col gap-4"
    >
      {/* Foto principal: los dos participantes cara a cara */}
      <figure className="flex flex-col gap-2">
        <div className="grid grid-cols-[1fr_auto_1fr] items-stretch gap-2 rounded-md border border-ink/80 bg-paper p-3 neu-inset sm:gap-4 sm:p-5">
          {SEATS.map((seat, i) => (
            <SeatPhoto
              key={seat}
              seat={seat}
              turno={p.turno}
              perfil={p.perfiles[seat]}
              onPerfil={(v) => p.onPerfil(seat, v)}
              editable={editing}
              order={i === 0 ? "order-1" : "order-3"}
            />
          ))}
          <div
            aria-hidden
            className="order-2 flex items-center font-display text-2xl font-bold text-ink/70 sm:text-4xl"
          >
            vs
          </div>
        </div>
        <figcaption className={cn(META, "text-center")}>
          {speaker && p.turno
            ? `Habla ${speaker.nombre} (${speaker.rol.toLowerCase()}) · expresión: ${EXPRESIONES[p.turno.expresion]}`
            : "OpenAI y Mistral, los dos participantes de la mesa"}
        </figcaption>
      </figure>

      {/* Antetítulo */}
      <p className={cn(KICKER, "text-ink")}>
        {p.especial
          ? `Edición especial · Turno ${p.index >= 0 ? p.index + 1 : "–"} de ${p.expected}`
          : p.turno
            ? `Ronda ${p.turno.ronda} de ${ROUNDS} · Turno ${p.index + 1} de ${p.expected}`
            : editing
              ? "Portada · Escribe la pregunta del debate"
              : `Turno – de ${p.expected}`}
      </p>

      {/* Titular: la pregunta (o el campo para escribirla) */}
      {editing ? (
        <form
          aria-label="Configuración del debate"
          onSubmit={(e) => {
            e.preventDefault()
            if (canSubmit) p.onSubmit()
          }}
          className="flex flex-col gap-3"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <label htmlFor="pregunta" id="titular" className={cn(META, "text-ink")}>
              Titular del debate (la pregunta)
            </label>
            <button
              type="button"
              onClick={p.onEjemplo}
              className={cn(
                "rounded-sm font-serif text-[13px] text-ink underline underline-offset-4 hover:no-underline",
                FOCUS
              )}
            >
              Usar pregunta de ejemplo
            </button>
          </div>
          <textarea
            id="pregunta"
            rows={2}
            value={p.pregunta}
            maxLength={MAX_QUESTION}
            onChange={(e) => p.onPregunta(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault()
                if (canSubmit) p.onSubmit()
              }
            }}
            placeholder="¿Qué deben debatir hoy las máquinas?"
            aria-invalid={onlySpaces}
            aria-describedby="pregunta-ayuda"
            className={cn(
              "w-full resize-none rounded-md border border-ink/40 bg-paper px-4 py-3 font-display text-[clamp(1.5rem,3.2vw,2.4rem)] leading-tight font-semibold text-ink neu-inset placeholder:text-ink/40",
              FOCUS
            )}
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p
              id="pregunta-ayuda"
              className={cn(
                "font-serif text-[12px]",
                onlySpaces ? "font-bold text-destructive" : "text-ink-soft"
              )}
            >
              {onlySpaces
                ? "La pregunta no puede contener solo espacios."
                : `${p.pregunta.length}/${MAX_QUESTION} caracteres · elige la personalidad de cada IA en su foto`}
            </p>
            <button type="submit" disabled={!canSubmit} className={BTN_PRIMARY}>
              Imprimir edición
            </button>
          </div>
        </form>
      ) : (
        <div className="flex flex-col gap-3">
          <h2
            id="titular"
            className="font-display text-[clamp(1.75rem,3.6vw,2.75rem)] leading-[1.08] font-semibold text-ink"
          >
            {p.titular ?? "Edición especial: las 28 expresiones de la redacción"}
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            {busy && (
              <button type="button" onClick={p.onStop} className={BTN}>
                <Square aria-hidden className="size-3.5" /> Detener
              </button>
            )}
            {!busy && (
              <button type="button" onClick={p.onNuevo} className={BTN}>
                {p.especial ? "Volver al debate" : "Nuevo debate"}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Estado y errores */}
      <div aria-live="polite" className="flex flex-col gap-3">
        {p.status && (
          <p className="flex items-center gap-2 font-serif text-[13px] text-ink-soft italic">
            {busy && <LoaderCircle aria-hidden className="size-4 animate-spin" />}
            {p.status}
          </p>
        )}
        {p.error && (
          <div
            role="alert"
            className="flex flex-col gap-3 rounded-md border border-destructive/60 bg-paper p-4 neu-inset"
          >
            <p className="flex gap-2 font-serif text-[14px] text-ink">
              <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0 text-destructive" />
              {p.error.message}
            </p>
            <button type="button" onClick={p.onRetry} className={cn(BTN, "self-start")}>
              <RotateCcw aria-hidden className="size-4" />
              {p.error.retryLabel}
            </button>
          </div>
        )}
      </div>

      {/* Artículo: el turno visible */}
      {!editing && (
        <section
          aria-label="Intervención visible"
          className="flex flex-col gap-4 border-t border-ink pt-4"
        >
          {p.turno && speaker ? (
            <div key={p.turno.n} className="flex flex-col gap-3">
              <p className={cn(META, "flex flex-wrap items-center gap-x-2 gap-y-1")}>
                <span
                  aria-hidden
                  className="inline-block size-2.5 rounded-full"
                  style={{ background: speaker.color }}
                />
                <span className="font-semibold" style={{ color: speaker.tinta }}>
                  Por {speaker.nombre}
                </span>
                <span>
                  ·{" "}
                  {p.turno.personalidad
                    ? PERSONALITIES[p.turno.personalidad].nombre
                    : speaker.rol}
                </span>
                <span>
                  · Expresión: {EXPRESIONES[p.turno.expresion]} ({p.turno.expresion})
                </span>
                {p.turno.expresion_recibida !== undefined && (
                  <span className="font-semibold text-destructive normal-case">
                    · propuso «{p.turno.expresion_recibida ?? "nada"}», no está en el
                    catálogo → reposo
                  </span>
                )}
              </p>
              <Typewriter
                text={p.turno.texto}
                className="font-serif text-[16px] leading-[1.75] text-ink first-letter:float-left first-letter:mt-1.5 first-letter:mr-2 first-letter:font-display first-letter:text-[3.4rem] first-letter:leading-[0.82] first-letter:font-bold sm:text-[17px]"
              />
            </div>
          ) : (
            <p className="flex items-center gap-2 py-6 font-serif text-[14px] text-ink-soft italic">
              {p.waiting ? (
                <>
                  <LoaderCircle aria-hidden className="size-4 animate-spin" />
                  {p.filter === "todos"
                    ? "La redacción está escribiendo el primer turno…"
                    : `Esperando el primer turno de ${IDENTIDAD[p.filter].nombre}…`}
                </>
              ) : (
                "No hay intervenciones que mostrar."
              )}
            </p>
          )}

          {/* Controles de lectura */}
          <div className="flex flex-col gap-3 border-t border-ink/30 pt-4">
            {!p.especial && (
              <div
                role="group"
                aria-label="Filtrar por participante"
                className="flex flex-wrap gap-2"
              >
                {(["todos", ...SEATS] as Filter[]).map((f) => (
                  <button
                    key={f}
                    type="button"
                    aria-pressed={p.filter === f}
                    onClick={() => p.onFilter(f)}
                    className={PILL}
                  >
                    {f !== "todos" && (
                      <span
                        aria-hidden
                        className="size-2 rounded-full border border-paper/60"
                        style={{ background: IDENTIDAD[f].color }}
                      />
                    )}
                    {f === "todos" ? "Todos" : IDENTIDAD[f].nombre}
                  </button>
                ))}
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={p.onPrev} disabled={!canPrev} className={BTN}>
                <ChevronLeft aria-hidden className="size-4" /> Anterior
              </button>
              <span className="order-first w-full text-center font-display text-sm font-medium tracking-wider text-ink tabular-nums uppercase sm:order-none sm:w-auto sm:px-2">
                Turno {p.index >= 0 ? p.index + 1 : "–"} de {p.expected}
              </span>
              <button type="button" onClick={p.onNext} disabled={!canNext} className={BTN}>
                Siguiente <ChevronRight aria-hidden className="size-4" />
              </button>
              <button
                type="button"
                onClick={p.onTogglePlay}
                disabled={!canPlay && !p.playing}
                aria-pressed={p.playing}
                className={cn(BTN, "sm:ml-auto")}
              >
                {p.playing ? (
                  <Pause aria-hidden className="size-4" />
                ) : (
                  <Play aria-hidden className="size-4" />
                )}
                {p.playing ? "Pausar" : "Reproducir"}
              </button>
            </div>
            <p className="font-serif text-[12px] text-ink-soft">
              Consejo: con el foco en la portada, usa las flechas ← → para cambiar de turno.
            </p>
          </div>
        </section>
      )}
    </article>
  )
}

/** Un participante dentro de la foto: avatar, nombre, rol, personalidad y estado. */
function SeatPhoto({
  seat,
  turno,
  perfil,
  onPerfil,
  editable,
  order,
}: {
  seat: Seat
  turno: Turno | null
  perfil: PersonalityId
  onPerfil: (v: PersonalityId) => void
  editable: boolean
  order: string
}) {
  const id = IDENTIDAD[seat]
  const speaking = turno?.modelo === seat
  // Si hay un turno visible y no es suyo, la foto pasa a blanco y negro.
  const dimmed = !!turno && !speaking
  const selectId = `personalidad-${seat}`

  return (
    <div
      className={cn(
        "flex min-w-0 flex-col items-center gap-2 rounded-md border-2 p-2 transition-[filter,opacity,border-color] duration-500 sm:p-3",
        order,
        dimmed && "opacity-55 grayscale"
      )}
      style={{ borderColor: speaking ? id.tinta : "transparent" }}
    >
      <BoopAvatar
        hablante={seat}
        expresion={speaking && turno ? turno.expresion : null}
        playKey={speaking && turno ? turno.n : null}
        maxSize={200}
      />
      <div className="flex flex-col items-center gap-1 text-center">
        <p
          className="font-display text-[clamp(1.1rem,2.2vw,1.5rem)] leading-none font-bold uppercase"
          style={{ color: id.tinta }}
        >
          {id.nombre}
        </p>
        <p className={META}>{id.rol}</p>
        {/* Indicador fijo de quién habla: no depende de la animación */}
        <p
          className={cn(
            "mt-1 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-display text-[11px] font-semibold tracking-[0.14em] uppercase",
            speaking ? "border-transparent text-paper" : "border-ink/40 text-ink-soft"
          )}
          style={speaking ? { background: id.tinta } : undefined}
        >
          <span aria-hidden>{speaking ? "●" : "○"}</span>
          {speaking ? "Habla" : turno ? "Escucha" : "Preparado"}
        </p>
      </div>
      {editable ? (
        <div className="flex w-full flex-col gap-1">
          <label htmlFor={selectId} className="sr-only">
            Personalidad de {id.nombre}
          </label>
          <select
            id={selectId}
            value={perfil}
            onChange={(e) => onPerfil(e.target.value as PersonalityId)}
            aria-describedby={`${selectId}-desc`}
            className={cn(
              "h-9 w-full cursor-pointer rounded-md border border-ink/60 bg-paper px-2 font-display text-[13px] tracking-wide text-ink uppercase neu-raised",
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
            className="min-h-[3.2em] text-center font-serif text-[11px] leading-snug text-ink-soft"
          >
            {PERSONALITIES[perfil].descripcion}
          </p>
        </div>
      ) : (
        <p className="font-serif text-[12px] text-ink italic">
          {PERSONALITIES[perfil].nombre}
        </p>
      )}
    </div>
  )
}
