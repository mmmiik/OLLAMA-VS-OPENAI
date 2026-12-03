"use client"

import { useEffect, useMemo, useState } from "react"

import { InterventionsGrid } from "@/components/times/interventions-grid"
import { LeadStory } from "@/components/times/lead-story"
import { Masthead } from "@/components/times/masthead"
import { ModeratorColumn } from "@/components/times/moderator-column"
import { Opinion } from "@/components/times/opinion"
import { TurnIndex } from "@/components/times/turn-index"
import type { Filter, Phase } from "@/components/times/ui"
import { EDICION_ESPECIAL } from "@/lib/edicion-especial"
import { ROUNDS, TOTAL_TURNS, type Perfiles, type Turno } from "@/lib/mesa"
import {
  MUESTRA_MODERACION,
  MUESTRA_PERFILES,
  MUESTRA_PREGUNTA,
  MUESTRA_TURNOS,
} from "@/lib/muestra"
import type { Moderacion } from "@/lib/synthesis"

const PLAY_INTERVAL_MS = 5000

/**
 * El periódico completo. FASE 2 (maqueta): «Imprimir edición» carga un debate
 * de muestra; en la fase 3 se conecta al debate real (/api/turnos + DeepSeek).
 * La edición especial (28 expresiones + 1 inválida) usa el mismo visor.
 */
export function TheMachineTimes() {
  const [pregunta, setPregunta] = useState("")
  const [perfiles, setPerfiles] = useState<Perfiles>(MUESTRA_PERFILES)
  const [titular, setTitular] = useState<string | null>(null)
  const [phase, setPhase] = useState<Phase>("idle")
  const [especial, setEspecial] = useState(false)
  const [turnos, setTurnos] = useState<Turno[]>([])
  const [moderacion, setModeracion] = useState<Moderacion | null>(null)
  const [filter, setFilter] = useState<Filter>("todos")
  const [cursor, setCursor] = useState(0)
  const [playing, setPlaying] = useState(false)

  const visible = useMemo(
    () => (filter === "todos" ? turnos : turnos.filter((t) => t.modelo === filter)),
    [turnos, filter]
  )
  const expected = especial
    ? turnos.length
    : filter === "todos"
      ? TOTAL_TURNS
      : ROUNDS
  const index = visible.length === 0 ? -1 : Math.min(cursor, visible.length - 1)
  const turno = index >= 0 ? visible[index] : null

  // Reproducción automática: avanza cada 5 s y se detiene en el último turno.
  useEffect(() => {
    if (!playing) return
    const id = setInterval(() => {
      if (index < visible.length - 1) setCursor(index + 1)
      else setPlaying(false)
    }, PLAY_INTERVAL_MS)
    return () => clearInterval(id)
  }, [playing, index, visible.length])

  /** Carga una edición desde el primer turno, sin filtro ni reproducción. */
  function cargar(lista: Turno[], conclusion: Moderacion | null) {
    setTurnos(lista)
    setModeracion(conclusion)
    setFilter("todos")
    setCursor(0)
    setPlaying(false)
    setPhase("done")
  }

  function imprimir() {
    setEspecial(false)
    setTitular(pregunta.trim() || MUESTRA_PREGUNTA)
    cargar(MUESTRA_TURNOS, MUESTRA_MODERACION)
  }

  function nuevo() {
    setEspecial(false)
    setPhase("idle")
    setTitular(null)
    setTurnos([])
    setModeracion(null)
    setPlaying(false)
  }

  function toggleEspecial() {
    if (especial) return nuevo()
    setEspecial(true)
    setTitular(null)
    cargar(EDICION_ESPECIAL, null)
    document.getElementById("portada")?.scrollIntoView({ behavior: "smooth" })
  }

  function openTurn(n: number) {
    setFilter("todos")
    setCursor(Math.max(0, turnos.findIndex((t) => t.n === n)))
    document.getElementById("portada")?.scrollIntoView({ behavior: "smooth" })
  }

  // DeepSeek habla en la edición especial; en el debate, muestra su conclusión.
  const deepseekHabla = turno?.modelo === "deepseek"

  return (
    <div className="flex flex-col gap-10">
      <Masthead especial={especial} onEspecial={toggleEspecial} />

      {/* Portada: índice · pieza principal · moderadora */}
      <section
        id="portada"
        aria-label="Portada"
        className="grid scroll-mt-6 gap-8 lg:grid-cols-[230px_minmax(0,1fr)_230px] lg:gap-0"
      >
        <TurnIndex
          items={visible}
          activeIndex={index}
          expected={phase === "idle" ? 0 : expected}
          onSelect={(i) => setCursor(i)}
          className="order-3 lg:order-1 lg:pr-6"
        />
        <div className="order-1 min-w-0 lg:order-2 lg:border-x lg:border-ink lg:px-7">
          <LeadStory
            phase={phase}
            especial={especial}
            titular={titular}
            pregunta={pregunta}
            onPregunta={setPregunta}
            onEjemplo={() => setPregunta(MUESTRA_PREGUNTA)}
            perfiles={perfiles}
            onPerfil={(seat, v) => setPerfiles((p) => ({ ...p, [seat]: v }))}
            onSubmit={imprimir}
            onNuevo={nuevo}
            onStop={() => {}}
            status={
              especial
                ? "Edición especial: un turno por cada una de las 28 expresiones, repartidos entre los tres avatares, y un último turno con una expresión inválida. Pulsa Reproducir para verlos todos."
                : phase === "done"
                  ? "Maqueta con un debate de muestra (fase 2). La conexión con los modelos llega en la fase 3."
                  : ""
            }
            error={null}
            onRetry={() => {}}
            turno={turno}
            index={index}
            count={visible.length}
            expected={expected}
            filter={filter}
            onFilter={(f) => {
              setFilter(f)
              setCursor(0)
            }}
            onPrev={() => setCursor(index - 1)}
            onNext={() => setCursor(index + 1)}
            playing={playing}
            onTogglePlay={() => {
              if (playing) return setPlaying(false)
              if (index >= visible.length - 1) setCursor(0)
              setPlaying(true)
            }}
            waiting={false}
          />
        </div>
        <ModeratorColumn
          phase={phase}
          moderacion={moderacion}
          expresion={
            deepseekHabla && turno ? turno.expresion : (moderacion?.expresion ?? null)
          }
          playKey={
            deepseekHabla && turno ? turno.n : moderacion ? "conclusion" : null
          }
          speaking={deepseekHabla}
          className="order-2 lg:order-3 lg:pl-6"
        />
      </section>

      <InterventionsGrid turnos={turnos} activeN={turno?.n ?? null} onOpen={openTurn} />

      {!especial && (
        <Opinion phase={phase} moderacion={moderacion} model="deepseek-r1:8b" />
      )}

      <footer className="border-t-2 border-ink pt-3 pb-1 text-center font-display text-[11px] tracking-[0.16em] text-ink-soft uppercase">
        The Machine Times · OpenAI y Mistral debaten · DeepSeek modera en local
      </footer>
    </div>
  )
}
