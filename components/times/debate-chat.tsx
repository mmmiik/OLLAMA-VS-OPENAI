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
import { useEffect, useRef } from "react"

import {
  BTN,
  BTN_PRIMARY,
  FOCUS,
  KICKER,
  META,
  type Filter,
  type Phase,
} from "@/components/times/ui"
import { Typewriter } from "@/components/times/typewriter"
import { useReducedMotion } from "@/hooks/use-reduced-motion"
import { EXPRESIONES } from "@/lib/expresiones"
import { IDENTIDAD, MAX_QUESTION, ROUNDS, SEATS, type Hablante, type Turno } from "@/lib/mesa"
import { PERSONALITIES } from "@/lib/personalities"
import { cn } from "@/lib/utils"

/** Control de texto de la barra de lectura (sin botón en relieve). */
const LINK = `rounded-sm text-ink underline-offset-4 transition-opacity hover:underline disabled:cursor-not-allowed disabled:no-underline disabled:opacity-30 ${FOCUS}`

export type DebateChatProps = {
  phase: Phase
  /** Se está mostrando la edición especial (prueba de expresiones). */
  especial: boolean
  /** Pregunta del debate en curso (titular). null = aún no se ha lanzado. */
  titular: string | null
  // Formulario (solo en fase idle)
  pregunta: string
  onPregunta: (v: string) => void
  onEjemplo: () => void
  onSubmit: () => void
  onNuevo: () => void
  onStop: () => void
  // Estado y errores
  status: string
  error: { message: string; retryLabel: string } | null
  onRetry: () => void
  // Conversación y navegación
  /** Turnos ya «dichos» (los que se muestran). */
  turnos: Turno[]
  index: number
  expected: number
  onSelect: (i: number) => void
  puedeAnterior: boolean
  onAnterior: () => void
  puedeSiguiente: boolean
  onSiguiente: () => void
  /** Turno que se está escribiendo letra a letra (null: ninguno). */
  animarN: number | null
  onEscrito: (n: number) => void
  /** Quién está pensando su turno (tres puntos animados). */
  pensando: Hablante | null
  filter: Filter
  onFilter: (f: Filter) => void
  playing: boolean
  onTogglePlay: () => void
  /** Siguen llegando intervenciones. */
  waiting: boolean
}

/**
 * Pieza central de la portada: la pregunta como titular y la conversación
 * entre OpenAI y Mistral, maquetada como la transcripción de una entrevista.
 */
export function DebateChat(p: DebateChatProps) {
  const busy = p.phase === "debating" || p.phase === "moderating"
  const editing = p.phase === "idle" && !p.especial
  const onlySpaces = p.pregunta.length > 0 && !p.pregunta.trim()
  const canSubmit = !!p.pregunta.trim() && !busy
  const count = p.turnos.length
  const turno = p.index >= 0 ? p.turnos[p.index] : null
  const reduced = useReducedMotion()

  // Al cambiar de turno, la intervención nueva se desplaza a la vista, pero
  // solo si el lector seguía la conversación (el turno anterior estaba a la
  // vista). Si ha subido a releer, no se le mueve. No en la primera carga.
  const listRef = useRef<HTMLOListElement>(null)
  const prevRef = useRef<number | null>(null)
  useEffect(() => {
    const prev = prevRef.current
    prevRef.current = turno?.n ?? null
    if (prev === null || !turno || prev === turno.n) return
    const list = listRef.current
    const anterior = list?.querySelector(`[data-n="${prev}"]`)
    if (anterior && !p.playing) {
      // Navegación manual (botones o índice): siempre se lleva a la vista.
    } else if (anterior) {
      const r = anterior.getBoundingClientRect()
      const seguia = r.bottom > 0 && r.top < window.innerHeight
      if (!seguia) return
    }
    list
      ?.querySelector(`[data-n="${turno.n}"]`)
      ?.scrollIntoView({ block: "nearest", behavior: reduced ? "auto" : "smooth" })
  }, [turno, reduced, p.playing])

  function onKeyDown(e: React.KeyboardEvent) {
    // Las flechas cambian de turno, salvo dentro de campos de texto o selectores.
    const tag = (e.target as HTMLElement).tagName
    if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return
    if (e.key === "ArrowLeft" && p.puedeAnterior) {
      e.preventDefault()
      p.onAnterior()
    } else if (e.key === "ArrowRight" && p.puedeSiguiente) {
      e.preventDefault()
      p.onSiguiente()
    }
  }

  return (
    <article
      aria-labelledby="titular"
      onKeyDown={onKeyDown}
      className="flex min-w-0 flex-col gap-4"
    >
      {/* Antetítulo */}
      <p className={cn(KICKER, "border-b-[3px] border-double border-ink pb-1.5 text-ink")}>
        {p.especial
          ? `Edición especial · Turno ${p.index >= 0 ? p.index + 1 : "–"} de ${p.expected}`
          : turno
            ? `El debate · Ronda ${turno.ronda} de ${ROUNDS} · Turno ${p.index + 1} de ${p.expected}`
            : "El debate de hoy"}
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
          <label htmlFor="pregunta" id="titular" className="sr-only">
            Titular del debate (la pregunta)
          </label>
          <textarea
            id="pregunta"
            rows={3}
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
              "field-sizing-content min-h-[5.5rem] w-full resize-none rounded-sm border border-ink/40 bg-paper px-4 py-3 font-headline text-[clamp(1.7rem,3.4vw,2.6rem)] leading-[1.08] font-bold tracking-[-0.02em] text-ink neu-inset placeholder:text-ink/40",
              FOCUS
            )}
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p
              id="pregunta-ayuda"
              className={cn(
                "flex items-center gap-3 font-serif text-[12px]",
                onlySpaces ? "font-bold text-destructive" : "text-ink-soft"
              )}
            >
              {onlySpaces
                ? "La pregunta no puede contener solo espacios."
                : `${p.pregunta.length}/${MAX_QUESTION}`}
              <button
                type="button"
                onClick={p.onEjemplo}
                className={cn(
                  "rounded-sm font-serif text-[13px] font-normal text-ink underline underline-offset-4 hover:no-underline",
                  FOCUS
                )}
              >
                Usar pregunta de ejemplo
              </button>
            </p>
            <button type="submit" disabled={!canSubmit} className={BTN_PRIMARY}>
              Imprimir edición
            </button>
          </div>
        </form>
      ) : (
        <div className="flex flex-col gap-3">
          <h2
            key={p.titular ?? "especial"}
            id="titular"
            className="ink-in-lento font-headline text-[clamp(2.4rem,5.2vw,4.25rem)] leading-[0.98] font-bold tracking-[-0.025em] text-balance text-ink"
          >
            {p.titular ?? "Edición especial: las 28 expresiones de la redacción"}
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            {busy ? (
              <button type="button" onClick={p.onStop} className={BTN}>
                <Square aria-hidden className="size-3.5" /> Detener
              </button>
            ) : (
              <button type="button" onClick={p.onNuevo} className={BTN}>
                {p.especial ? "Volver al debate" : "Nuevo debate"}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Estado y errores */}
      <div aria-live="polite" className="flex flex-col gap-3 empty:hidden">
        {p.status && (
          <p className="flex items-center gap-2 font-serif text-[13px] text-ink-soft italic">
            {busy && <LoaderCircle aria-hidden className="size-4 animate-spin" />}
            {p.status}
          </p>
        )}
        {p.error && (
          <div
            role="alert"
            className="flex flex-col gap-3 rounded-sm border border-destructive/60 bg-paper p-4 neu-inset"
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

      {/* La conversación */}
      {editing ? (
        <p className="border-t border-ink/30 pt-4 font-serif text-[14px] leading-relaxed text-ink-soft italic">
          Aquí se imprimirá la conversación entre OpenAI y Mistral, turno a turno.
          Elige la personalidad de cada una bajo su foto.
        </p>
      ) : (
        <section aria-label="Conversación" className="flex flex-col">
          {/* Controles de lectura: una línea de texto entre filetes, como en un diario */}
          <nav
            aria-label="Lectura de la conversación"
            className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-y border-ink/70 py-2 font-display text-[12px] tracking-[0.14em] uppercase"
          >
            {!p.especial ? (
              <div role="group" aria-label="Filtrar por participante" className="flex items-center gap-2.5">
                <span className="text-ink-soft">Ver:</span>
                {(["todos", ...SEATS] as Filter[]).map((f, i) => (
                  <span key={f} className="flex items-center gap-2.5">
                    {i > 0 && (
                      <span aria-hidden className="text-ink/40">
                        ·
                      </span>
                    )}
                    <button
                      type="button"
                      aria-pressed={p.filter === f}
                      onClick={() => p.onFilter(f)}
                      className={cn(LINK, "aria-pressed:underline aria-pressed:decoration-2")}
                      style={f !== "todos" ? { color: IDENTIDAD[f].tinta } : undefined}
                    >
                      {f === "todos" ? "Todos" : IDENTIDAD[f].nombre}
                    </button>
                  </span>
                ))}
              </div>
            ) : (
              <span aria-hidden />
            )}
            <div className="flex items-center gap-3 sm:gap-4">
              <button
                type="button"
                onClick={p.onAnterior}
                disabled={!p.puedeAnterior}
                className={cn(LINK, "inline-flex items-center gap-1")}
              >
                <ChevronLeft aria-hidden className="size-3.5" /> Anterior
              </button>
              <span className="font-headline text-[17px] font-bold tracking-normal whitespace-nowrap tabular-nums lining-nums">
                {p.index >= 0 ? p.index + 1 : "–"} / {p.expected}
              </span>
              <button
                type="button"
                onClick={p.onSiguiente}
                disabled={!p.puedeSiguiente}
                className={cn(LINK, "inline-flex items-center gap-1")}
              >
                Siguiente <ChevronRight aria-hidden className="size-3.5" />
              </button>
              <span aria-hidden className="h-4 border-l border-ink/40" />
              <button
                type="button"
                onClick={p.onTogglePlay}
                disabled={count === 0 && !p.waiting}
                aria-pressed={p.playing}
                className={cn(LINK, "inline-flex items-center gap-1.5")}
              >
                {p.playing ? (
                  <Pause aria-hidden className="size-3.5" />
                ) : (
                  <Play aria-hidden className="size-3.5" />
                )}
                {p.playing ? "Pausar" : "Reproducir"}
              </button>
            </div>
          </nav>

          {count === 0 && !p.pensando ? (
            <p className="flex items-center gap-2 py-6 font-serif text-[14px] text-ink-soft italic">
              {p.waiting && p.filter !== "todos"
                ? `Aún no ha hablado ${IDENTIDAD[p.filter].nombre}.`
                : "No hay intervenciones que mostrar."}
            </p>
          ) : (
            <ol ref={listRef} className="flex flex-col pt-2">
              {p.turnos.map((t, i) => (
                <Intervencion
                  key={t.n}
                  turno={t}
                  active={i === p.index}
                  first={i === 0}
                  animate={t.n === p.animarN}
                  onDone={() => p.onEscrito(t.n)}
                  onSelect={() => p.onSelect(i)}
                />
              ))}
              {p.pensando && <Pensando hablante={p.pensando} />}
            </ol>
          )}
        </section>
      )}
    </article>
  )
}

/**
 * Una intervención de la transcripción. OpenAI a la izquierda y Mistral a la
 * derecha, con un filete de su color; la moderadora (edición especial), al
 * centro. La activa se resalta y su gesto se ve en la foto de la derecha.
 */
function Intervencion({
  turno: t,
  active,
  first,
  animate,
  onDone,
  onSelect,
}: {
  turno: Turno
  active: boolean
  first: boolean
  /** Se escribe letra a letra (la primera vez que se dice). */
  animate: boolean
  onDone: () => void
  onSelect: () => void
}) {
  const id = IDENTIDAD[t.modelo]
  const lado =
    t.modelo === "openai"
      ? "mr-6 border-l-2 sm:mr-14"
      : t.modelo === "mistral"
        ? "ml-6 border-r-2 sm:ml-14"
        : "mx-3 border-y border-dotted sm:mx-10"
  const derecha = t.modelo === "mistral"

  return (
    <li
      data-n={t.n}
      aria-current={active ? "true" : undefined}
      className={cn(
        // Margen interior en los cuatro lados: el texto no toca el borde de la caja.
        "ink-in my-2 scroll-mt-44 scroll-mb-28 px-5 py-4 transition-colors duration-300 sm:px-6 lg:scroll-mt-24",
        lado,
        active && "bg-ink/[0.05]"
      )}
      style={{ borderColor: t.modelo === "deepseek" ? undefined : id.tinta }}
    >
      <button
        type="button"
        onClick={onSelect}
        className={cn(
          META,
          "mb-1 flex w-full flex-wrap items-baseline gap-x-2 rounded-sm text-left",
          derecha && "justify-end text-right",
          t.modelo === "deepseek" && "justify-center text-center",
          FOCUS
        )}
      >
        <span className="text-[13px] font-semibold" style={{ color: id.tinta }}>
          {id.nombre}
        </span>
        <span>
          {t.personalidad ? PERSONALITIES[t.personalidad].nombre : id.rol} · turno {t.n}
        </span>
        <span className="font-serif tracking-normal normal-case italic">
          ({EXPRESIONES[t.expresion].toLowerCase()})
        </span>
        {t.expresion_recibida !== undefined && (
          <span className="font-semibold text-destructive normal-case">
            propuso «{t.expresion_recibida ?? "nada"}», no está en el catálogo → reposo
          </span>
        )}
      </button>
      <Typewriter
        text={t.texto}
        animate={animate}
        onDone={onDone}
        className={cn(
          "font-serif text-[16px] leading-[1.7] font-normal tracking-[-0.006em] text-pretty text-ink",
          first &&
            "first-letter:float-left first-letter:mt-1 first-letter:mr-2 first-letter:font-headline first-letter:text-[3.6rem] first-letter:leading-[0.78] first-letter:font-extrabold"
        )}
      />
    </li>
  )
}

/**
 * «Mistral está pensando ···»: el siguiente turno se está preparando. Tres
 * puntos que laten, en un bocadillo del lado de quien va a hablar.
 */
function Pensando({ hablante }: { hablante: Hablante }) {
  const id = IDENTIDAD[hablante]
  const derecha = hablante === "mistral"
  return (
    <li
      aria-live="polite"
      className={cn(
        "ink-in my-2 flex flex-col gap-2 px-5 py-4 sm:px-6",
        hablante === "openai"
          ? "mr-6 border-l-2 sm:mr-14"
          : derecha
            ? "ml-6 items-end border-r-2 sm:ml-14"
            : "mx-3 items-center border-y border-dotted sm:mx-10"
      )}
      style={{ borderColor: hablante === "deepseek" ? undefined : id.tinta }}
    >
      <p className={cn(META, "flex items-baseline gap-2")}>
        <span className="text-[13px] font-semibold" style={{ color: id.tinta }}>
          {id.nombre}
        </span>
        <span className="font-serif tracking-normal normal-case italic">está pensando…</span>
      </p>
      <span aria-hidden className="flex items-center gap-1.5 py-1">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="size-2 animate-bounce rounded-full motion-reduce:animate-none"
            style={{ background: id.tinta, animationDelay: `${i * 160}ms` }}
          />
        ))}
      </span>
    </li>
  )
}
