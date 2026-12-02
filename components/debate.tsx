"use client"

import { useEffect, useMemo, useRef, useState } from "react"

import { ChatCard } from "@/components/chat-card"
import { ChatInput } from "@/components/chat-input"
import {
  JUDGE,
  ORDER,
  ROUNDS,
  SPEAKERS,
  buildMessages,
  buildVerdictMessages,
  parseVerdict,
  type Participant,
  type Turn,
  type Verdict,
} from "@/lib/debate"
import { streamReply } from "@/lib/stream"
import { cn } from "@/lib/utils"

type Status = "idle" | "running" | "judging" | "done" | "stopped" | "error"

const TOTAL_TURNS = ROUNDS * ORDER.length

export function Debate() {
  const [topic, setTopic] = useState("")
  const [input, setInput] = useState("")
  const [turns, setTurns] = useState<Turn[]>([])
  const [verdict, setVerdict] = useState("")
  const [status, setStatus] = useState<Status>("idle")
  const [error, setError] = useState<string | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [turns, verdict, status])

  useEffect(() => () => abortRef.current?.abort(), [])

  async function runDebate(newTopic: string) {
    const controller = new AbortController()
    abortRef.current = controller
    setTopic(newTopic)
    setTurns([])
    setVerdict("")
    setError(null)
    setStatus("running")

    const history: Turn[] = []
    try {
      for (let round = 1; round <= ROUNDS; round++) {
        for (const speaker of ORDER) {
          const messages = buildMessages(newTopic, history, speaker)
          const turn: Turn = { speaker, round, content: "" }
          history.push(turn)
          setTurns(history.map((t) => ({ ...t })))

          for await (const chunk of streamReply(
            SPEAKERS[speaker].provider,
            messages,
            controller.signal
          )) {
            turn.content += chunk
            setTurns(history.map((t) => ({ ...t })))
          }
          turn.content = turn.content.trim()
        }
      }

      setStatus("judging")
      for await (const chunk of streamReply(
        JUDGE.provider,
        buildVerdictMessages(newTopic, history),
        controller.signal
      )) {
        setVerdict((v) => v + chunk)
      }
      setStatus("done")
    } catch (err) {
      if (controller.signal.aborted) {
        setStatus("stopped")
      } else {
        setError(err instanceof Error ? err.message : "Error desconocido")
        setStatus("error")
      }
    }
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const text = input.trim()
    if (!text || running) return
    setInput("")
    runDebate(text)
  }

  const debating = status === "running"
  const judging = status === "judging"
  const running = debating || judging
  const current = turns[turns.length - 1]
  const parsed = useMemo(
    () => (status === "done" ? parseVerdict(verdict) : null),
    [status, verdict]
  )

  const judgeStatus = {
    idle: "Esperando tema",
    running: `Escuchando · Ronda ${current?.round ?? 1}/${ROUNDS}`,
    judging: "Deliberando…",
    done: "Veredicto emitido",
    stopped: "Debate detenido",
    error: "Debate interrumpido",
  }[status]

  return (
    <ChatCard>
      <header className="mb-3 grid grid-cols-[1fr_auto_1fr] items-start gap-2 text-slate-100 sm:gap-4">
        <SpeakerTag p={SPEAKERS.demos} />
        <JudgeTag
          status={judgeStatus}
          active={running}
          onStop={running ? () => abortRef.current?.abort() : undefined}
        />
        <SpeakerTag p={SPEAKERS.tribuno} align="right" />
      </header>

      <ProgressBar turns={turns} streaming={debating} judging={judging} />

      <div className="-mx-2 mt-3 flex flex-1 flex-col gap-4 overflow-y-auto px-2 py-2">
        {!topic && (
          <p className="m-auto max-w-sm text-center text-sm text-rose-100/80">
            Escribe una pregunta u opinión y {SPEAKERS.demos.name} y{" "}
            {SPEAKERS.tribuno.name} la debatirán: {ROUNDS} intervenciones cada
            uno. Al terminar, {JUDGE.name} emitirá su veredicto.
          </p>
        )}

        {topic && (
          <div className="self-center rounded-2xl bg-neu px-4 py-2 text-center text-sm font-medium text-slate-100 shadow-neu-inset">
            «{topic}»
          </div>
        )}

        {turns.map((t, i) => {
          const s = SPEAKERS[t.speaker]
          const left = t.speaker === ORDER[0]
          const isFinal = t.round === ROUNDS
          const isStreaming = debating && i === turns.length - 1
          return (
            <div
              key={i}
              className={cn(
                "flex max-w-[85%] flex-col gap-1",
                left ? "self-start" : "items-end self-end"
              )}
            >
              <span className="px-2 text-xs text-rose-100/80">
                <span className={cn("font-semibold", s.accent.text)}>
                  {s.name}
                </span>{" "}
                · {isFinal ? "Conclusión final" : `${t.round}/${ROUNDS}`}
              </span>
              <div
                className={cn(
                  "rounded-2xl bg-neu px-4 py-3 text-sm whitespace-pre-wrap text-slate-100",
                  left
                    ? "border-l-4 shadow-neu-inset"
                    : "border-r-4 shadow-neu-sm",
                  s.accent.border,
                  isFinal && "ring-1 ring-rose-200/40"
                )}
              >
                {t.content ||
                  (isStreaming && <span className="animate-pulse">…</span>)}
              </div>
            </div>
          )
        })}

        {(judging || verdict) && (
          <>
            <div className="mt-2 flex items-center gap-3 text-xs">
              <span className="h-px flex-1 bg-emerald-200/40" />
              <span className={cn("font-semibold", JUDGE.accent.text)}>
                ⚖️ {JUDGE.name} toma la palabra
              </span>
              <span className="h-px flex-1 bg-emerald-200/40" />
            </div>
            <VerdictCard raw={verdict} parsed={parsed} />
          </>
        )}

        {status === "done" && (
          <p className="self-center text-xs text-rose-100/80">Fin del debate</p>
        )}
        {status === "stopped" && (
          <p className="self-center text-xs text-rose-100/80">
            Debate detenido
          </p>
        )}
        {error && (
          <p className="max-w-md self-center rounded-2xl bg-neu px-4 py-3 text-center text-xs text-rose-50 shadow-neu-inset">
            ⚠️ {error}
          </p>
        )}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={handleSubmit} className="mt-4">
        <ChatInput
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={running}
          placeholder="Propón un tema o una opinión para el debate..."
        />
      </form>
    </ChatCard>
  )
}

function SpeakerTag({
  p,
  align = "left",
}: {
  p: Participant
  align?: "left" | "right"
}) {
  return (
    <div
      className={cn(
        "flex min-w-0 flex-col rounded-2xl bg-neu px-3 py-2 shadow-neu-sm sm:px-4",
        align === "right" ? "items-end border-r-4" : "border-l-4",
        p.accent.border
      )}
    >
      <span
        className={cn("font-heading text-sm font-semibold", p.accent.text)}
      >
        {p.name}
      </span>
      <span className="truncate text-[11px] text-rose-100/70">{p.model}</span>
    </div>
  )
}

function JudgeTag({
  status,
  active,
  onStop,
}: {
  status: string
  active: boolean
  onStop?: () => void
}) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-2xl bg-neu px-3 py-2 text-center shadow-neu-inset sm:px-5">
      <span
        className={cn(
          "font-heading text-sm font-semibold whitespace-nowrap",
          JUDGE.accent.text
        )}
      >
        ⚖️ {JUDGE.name}
      </span>
      <span className="text-[11px] text-rose-100/70">
        {JUDGE.model} · mediadora
      </span>
      <span className="flex items-center gap-1.5 text-[11px] whitespace-nowrap text-slate-100">
        <span
          className={cn(
            "size-1.5 rounded-full",
            JUDGE.accent.dot,
            active && "animate-pulse"
          )}
        />
        {status}
      </span>
      {onStop && (
        <button
          type="button"
          onClick={onStop}
          className="mt-1 rounded-full bg-neu px-3 py-1 text-xs shadow-neu-sm active:shadow-neu-inset"
        >
          Detener
        </button>
      )}
    </div>
  )
}

function ProgressBar({
  turns,
  streaming,
  judging,
}: {
  turns: Turn[]
  streaming: boolean
  judging: boolean
}) {
  return (
    <div
      className="flex gap-1"
      role="progressbar"
      aria-label="Progreso del debate"
      aria-valuemin={0}
      aria-valuemax={TOTAL_TURNS}
      aria-valuenow={turns.length}
    >
      {Array.from({ length: TOTAL_TURNS }, (_, i) => {
        const speaker = SPEAKERS[ORDER[i % ORDER.length]]
        const reached = i < turns.length
        const inProgress = streaming && i === turns.length - 1
        return (
          <span
            key={i}
            className={cn(
              "h-1.5 flex-1 rounded-full",
              reached ? speaker.accent.bar : "bg-black/20",
              inProgress && "animate-pulse"
            )}
          />
        )
      })}
      <span
        className={cn(
          "ml-1 h-1.5 w-6 rounded-full",
          judging || turns.length === TOTAL_TURNS
            ? JUDGE.accent.bar
            : "bg-black/20",
          judging && "animate-pulse"
        )}
        title={`Veredicto de ${JUDGE.name}`}
      />
    </div>
  )
}

function VerdictCard({
  raw,
  parsed,
}: {
  raw: string
  parsed: Verdict | null
}) {
  return (
    <section className="flex flex-col gap-4 rounded-3xl border-t-4 border-emerald-300 bg-neu p-5 text-slate-100 shadow-neu">
      <header className="flex items-baseline justify-between gap-2">
        <span
          className={cn("font-heading text-sm font-semibold", JUDGE.accent.text)}
        >
          ⚖️ Veredicto de {JUDGE.name}
        </span>
        <span className="text-[11px] text-rose-100/70">{JUDGE.model}</span>
      </header>

      {!parsed ? (
        <div className="rounded-2xl bg-neu px-4 py-3 text-sm whitespace-pre-wrap shadow-neu-inset">
          {raw.trim() || <span className="animate-pulse">…</span>}
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-2">
            {parsed.speakers.map((s) => {
              const p = SPEAKERS[s.id]
              return (
                <div key={s.id} className="flex items-center gap-3 text-sm">
                  <span className={cn("w-16 font-semibold", p.accent.text)}>
                    {p.name}
                  </span>
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-black/20 shadow-neu-inset">
                    <div
                      className={cn("h-full rounded-full", p.accent.bar)}
                      style={{ width: `${(s.score ?? 0) * 10}%` }}
                    />
                  </div>
                  <span className="w-10 text-right tabular-nums">
                    {s.score ?? "–"}/10
                  </span>
                </div>
              )
            })}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {parsed.speakers.map((s) => {
              const p = SPEAKERS[s.id]
              return (
                <div
                  key={s.id}
                  className={cn(
                    "flex flex-col gap-2 rounded-2xl border-l-4 bg-neu px-4 py-3 text-sm shadow-neu-inset",
                    p.accent.border
                  )}
                >
                  <span className={cn("font-semibold", p.accent.text)}>
                    {p.name}
                  </span>
                  {s.positives && (
                    <p className="whitespace-pre-wrap">
                      <span className="font-semibold">➕ </span>
                      {s.positives}
                    </p>
                  )}
                  {s.negatives && (
                    <p className="whitespace-pre-wrap">
                      <span className="font-semibold">➖ </span>
                      {s.negatives}
                    </p>
                  )}
                </div>
              )
            })}
          </div>

          <div className="rounded-2xl border border-emerald-200/50 bg-neu px-4 py-3 text-sm shadow-neu-sm">
            <span className={cn("font-semibold", JUDGE.accent.text)}>
              Veredicto:{" "}
            </span>
            <span className="whitespace-pre-wrap">{parsed.verdict}</span>
          </div>
        </>
      )}
    </section>
  )
}
