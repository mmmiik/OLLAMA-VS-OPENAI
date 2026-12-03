"use client"

import { useEffect, useMemo, useState } from "react"

import { DebateChat } from "@/components/times/debate-chat"
import { Masthead } from "@/components/times/masthead"
import { Opinion } from "@/components/times/opinion"
import { Participants } from "@/components/times/participants"
import { TurnIndex } from "@/components/times/turn-index"
import type { Filter, Phase } from "@/components/times/ui"
import { useDebate } from "@/hooks/use-debate"
import { EDICION_ESPECIAL } from "@/lib/edicion-especial"
import { useReducedMotion } from "@/hooks/use-reduced-motion"
import { ROUNDS, SEATS, TOTAL_TURNS, type Hablante, type Perfiles } from "@/lib/mesa"
import { MUESTRA_PERFILES, MUESTRA_PREGUNTA } from "@/lib/muestra"
import { OLLAMA_MODEL } from "@/lib/stream"
import { cn } from "@/lib/utils"

/**
 * El periódico completo. «Imprimir edición» lanza el debate real: OpenAI y
 * Mistral en el servidor (/api/turnos) y DeepSeek moderando en local (Ollama).
 * La edición especial (28 expresiones + 1 inválida) usa el mismo visor y, al
 * salir, se vuelve al debate que hubiera.
 */
export function TheMachineTimes() {
  const debate = useDebate()
  const [pregunta, setPregunta] = useState("")
  const [perfiles, setPerfiles] = useState<Perfiles>(MUESTRA_PERFILES)
  const [titular, setTitular] = useState<string | null>(null)
  const [especial, setEspecial] = useState(false)
  const [filter, setFilter] = useState<Filter>("todos")
  // El avance se cuenta por número de turno (no por posición en la lista), así
  // que filtrar y volver a «Todos» no cambia lo que ya se ha dicho.
  /** Turno que se está leyendo (0 = aún ninguno). */
  const [cursorN, setCursorN] = useState(0)
  /** Último turno que ya se ha «dicho» (los siguientes aún no se muestran). */
  const [alcanceN, setAlcanceN] = useState(0)
  /** Último turno que ya terminó de escribirse (no se vuelve a animar). */
  const [escritoN, setEscritoN] = useState(0)
  const [playing, setPlaying] = useState(false)
  /** Se pausó al filtrar: al volver a «Todos», la conversación sigue sola. */
  const [seguir, setSeguir] = useState(false)
  const reduced = useReducedMotion()

  const phase: Phase = especial ? "done" : debate.phase
  const turnos = especial ? EDICION_ESPECIAL : debate.turnos
  const moderacion = especial ? null : debate.moderacion
  const busy = debate.phase === "debating" || debate.phase === "moderating"
  const waiting = !especial && debate.phase === "debating"

  const visible = useMemo(
    () => (filter === "todos" ? turnos : turnos.filter((t) => t.modelo === filter)),
    [turnos, filter]
  )
  const expected = especial
    ? turnos.length
    : filter === "todos"
      ? TOTAL_TURNS
      : ROUNDS
  /** Lo ya dicho (con el filtro aplicado): es lo que se ve en el chat y el índice. */
  const hasta = Math.max(alcanceN, cursorN)
  const dichos = useMemo(() => visible.filter((t) => t.n <= hasta), [visible, hasta])
  /** Posición del turno leído dentro de `dichos` (o el último anterior a él). */
  let index = -1
  dichos.forEach((t, i) => {
    if (t.n <= cursorN) index = i
  })

  const actual = turnos.find((t) => t.n === cursorN) ?? null
  /** Siguiente turno de la conversación que ya ha llegado. */
  const siguiente = turnos.find((t) => t.n > cursorN) ?? null
  const actualEscrito = cursorN <= escritoN
  const enTodos = filter === "todos"

  // Quien habla a continuación «está pensando» (tres puntos) desde que termina
  // el turno anterior hasta que empieza a escribirse el suyo, aunque ya haya
  // llegado: así la conversación no parece grabada.
  const pensando: Hablante | null =
    playing && enTodos && actualEscrito
      ? siguiente
        ? siguiente.n > alcanceN
          ? siguiente.modelo
          : null
        : waiting
          ? SEATS[turnos.length % SEATS.length]
          : null
      : null

  // La lectura llegó al final: lo que viene después (la moderación) ya se ve.
  const alFinal = !siguiente && actualEscrito && !waiting
  const leido = (!playing && !seguir) || alFinal
  // Mientras la conversación aún «se está diciendo», la moderadora espera.
  const phaseVista: Phase =
    !especial && !leido && (phase === "moderating" || phase === "done") ? "debating" : phase

  // Reproducción: cuando el turno actual termina de escribirse, el siguiente
  // «piensa» un rato y luego escribe. Si aún no ha llegado, sigue pensando;
  // al final, se detiene.
  const siguienteN = siguiente?.n ?? null
  /** El siguiente aún no se ha dicho (si no, se está releyendo). */
  const siguienteNuevo = siguienteN !== null && siguienteN > alcanceN
  const siguienteLargo = siguiente?.texto.length ?? 0
  const actualLargo = actual?.texto.length ?? 0
  useEffect(() => {
    if (!playing || !enTodos || !actualEscrito) return
    // Sin animación, antes hay tiempo para leer el turno entero.
    const lectura = reduced && actualLargo ? Math.min(10000, Math.max(2500, actualLargo * 30)) : 0
    if (siguienteN !== null) {
      const piensa = siguienteNuevo ? 1300 + Math.min(1800, siguienteLargo * 3) : 1400
      const id = setTimeout(() => {
        setCursorN(siguienteN)
        setAlcanceN((a) => Math.max(a, siguienteN))
      }, lectura + piensa)
      return () => clearTimeout(id)
    }
    if (!waiting) {
      const id = setTimeout(() => setPlaying(false), lectura + 1200)
      return () => clearTimeout(id)
    }
  }, [
    playing,
    enTodos,
    actualEscrito,
    siguienteN,
    siguienteNuevo,
    siguienteLargo,
    actualLargo,
    waiting,
    reduced,
  ])

  /**
   * Lleva la lectura al turno `n`. El que se estaba escribiendo se da por
   * escrito (no se vuelve a animar); el de destino se escribe si es nuevo.
   */
  function irA(n: number) {
    setEscritoN((e) => Math.max(e, cursorN))
    setCursorN(n)
    setAlcanceN((a) => Math.max(a, n))
  }

  /** Empieza una edición desde cero y la conversación se reproduce sola. */
  function reproducirDesdeCero() {
    setFilter("todos")
    setCursorN(0)
    setAlcanceN(0)
    setEscritoN(0)
    setSeguir(false)
    setPlaying(true)
  }

  /** Muestra una edición ya leída entera, sin reproducir. */
  function mostrarEntera() {
    setFilter("todos")
    setCursorN(1)
    setAlcanceN(Number.MAX_SAFE_INTEGER)
    setEscritoN(Number.MAX_SAFE_INTEGER)
    setSeguir(false)
    setPlaying(false)
  }

  /** Vuelve al primer turno para releer la conversación (ya escrita). */
  function mostrarDesdeElPrincipio() {
    setEscritoN((e) => Math.max(e, cursorN))
    setCursorN(turnos[0]?.n ?? 0)
  }

  /** Filtrar es para repasar: pausa la conversación y, al volver, sigue. */
  function filtrar(f: Filter) {
    if (f === filter) return
    if (f !== "todos") {
      if (playing) {
        setSeguir(true)
        setPlaying(false)
      }
    } else if (seguir) {
      setSeguir(false)
      setPlaying(true)
    }
    setFilter(f)
  }

  function imprimir() {
    const q = pregunta.trim()
    if (!q || busy) return
    setEspecial(false)
    setTitular(q)
    reproducirDesdeCero()
    debate.start(q, perfiles)
  }

  function nuevo() {
    setEspecial(false)
    setTitular(null)
    setPlaying(false)
    debate.reset()
  }

  function toggleEspecial() {
    if (especial) {
      // Vuelve al debate que hubiera (o a la portada vacía), ya leído.
      setEspecial(false)
      mostrarEntera()
      return
    }
    if (busy) return
    setEspecial(true)
    reproducirDesdeCero()
    document.getElementById("portada")?.scrollIntoView({ behavior: "smooth" })
  }

  // El estado sigue a lo que se ve, no al servidor (que va por delante).
  const status = especial
    ? "Un turno por cada una de las 28 expresiones; el último propone una inválida."
    : phaseVista === "debating"
      ? ""
      : phaseVista === "moderating"
        ? "DeepSeek está leyendo el debate en tu ordenador y redactando el editorial. Suele tardar entre 10 y 30 segundos…"
        : debate.detenido
          ? "Edición detenida: se imprime lo recibido hasta ahora."
          : ""

  return (
    <div className="flex flex-col gap-8">
      <Masthead especial={especial} onEspecial={toggleEspecial} disabled={busy} />

      {/* Portada: índice · conversación · fotos de los participantes */}
      <section
        id="portada"
        aria-label="Portada"
        className="grid scroll-mt-6 gap-8 lg:grid-cols-[210px_minmax(0,1fr)_250px] lg:gap-0"
      >
        <TurnIndex
          items={dichos}
          activeIndex={index}
          // Los huecos «por imprimir» solo tienen sentido con la conversación entera.
          expected={enTodos ? expected : dichos.length}
          onSelect={(i) => dichos[i] && irA(dichos[i].n)}
          className="order-3 lg:sticky lg:top-6 lg:order-1 lg:self-start lg:pr-6"
        />
        <div className="order-2 min-w-0 lg:border-x lg:border-ink/60 lg:px-8">
          <DebateChat
            phase={phase}
            especial={especial}
            titular={titular}
            pregunta={pregunta}
            onPregunta={setPregunta}
            onEjemplo={() => setPregunta(MUESTRA_PREGUNTA)}
            onSubmit={imprimir}
            onNuevo={especial ? toggleEspecial : nuevo}
            onStop={debate.stop}
            status={status}
            error={especial ? null : debate.error}
            onRetry={() => {
              if (debate.error?.fase === "debate") reproducirDesdeCero()
              debate.retry()
            }}
            turnos={dichos}
            index={index}
            expected={expected}
            onSelect={(i) => dichos[i] && irA(dichos[i].n)}
            puedeAnterior={index > 0}
            onAnterior={() => index > 0 && irA(dichos[index - 1].n)}
            // Con «Todos» se puede avanzar a un turno ya recibido aunque no se
            // haya dicho; con un filtro, solo se repasa lo ya dicho.
            puedeSiguiente={enTodos ? !!siguiente : index < dichos.length - 1}
            onSiguiente={() => {
              if (enTodos && siguiente) irA(siguiente.n)
              else if (index < dichos.length - 1) irA(dichos[index + 1].n)
            }}
            animarN={cursorN > escritoN ? cursorN : null}
            onEscrito={(n) => setEscritoN((e) => Math.max(e, n))}
            pensando={pensando}
            filter={filter}
            onFilter={filtrar}
            playing={playing}
            onTogglePlay={() => {
              setSeguir(false)
              if (playing) return setPlaying(false)
              // Reproducir siempre es la conversación entera (quita el filtro).
              if (alFinal) mostrarDesdeElPrincipio()
              setFilter("todos")
              setPlaying(true)
            }}
            waiting={waiting}
          />
        </div>
        <Participants
          phase={phaseVista}
          turnos={dichos}
          index={index}
          escribiendo={pensando}
          perfiles={perfiles}
          onPerfil={(seat, v) => setPerfiles((p) => ({ ...p, [seat]: v }))}
          editable={phase === "idle" && !especial}
          // La conclusión no se anuncia hasta que la conversación termina de verse.
          moderacion={leido ? moderacion : null}
          fijo={phase !== "idle" || especial}
          className={cn(
            "order-1 lg:sticky lg:top-6 lg:order-3 lg:self-start lg:pl-6",
            (phase !== "idle" || especial) &&
              "max-lg:sticky max-lg:top-0 max-lg:z-20 max-lg:-mx-4 max-lg:border-b max-lg:border-ink max-lg:bg-paper/95 max-lg:px-4 max-lg:py-2 max-lg:backdrop-blur-[2px] sm:max-lg:-mx-8 sm:max-lg:px-8"
          )}
        />
      </section>

      {!especial && (phaseVista === "moderating" || (moderacion && leido)) && (
        <Opinion phase={phaseVista} moderacion={moderacion} model={OLLAMA_MODEL} />
      )}

      <footer className="flex flex-col items-center gap-1 border-t border-ink pt-3 pb-1 text-center">
        <span aria-hidden className="text-ink-soft">✦ ✦ ✦</span>
        <p className="font-display text-[11px] tracking-[0.16em] text-ink-soft uppercase">
          Impreso por The Machine Times · OpenAI y Mistral debaten · DeepSeek modera en local
        </p>
      </footer>
    </div>
  )
}
