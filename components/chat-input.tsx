import { SendHorizontal } from "lucide-react"

import { cn } from "@/lib/utils"

export function ChatInput({
  className,
  disabled,
  ...props
}: React.ComponentProps<"input">) {
  return (
    <div
      className={cn(
        "flex items-center gap-3 rounded-full bg-neu py-2 pr-2 pl-5 shadow-neu-inset",
        className
      )}
    >
      <input
        type="text"
        placeholder="Escribe un mensaje..."
        disabled={disabled}
        className="h-10 flex-1 bg-transparent text-slate-200 outline-none placeholder:text-rose-200/70 disabled:opacity-60"
        {...props}
      />
      <button
        type="submit"
        aria-label="Enviar"
        disabled={disabled}
        className="flex size-10 shrink-0 items-center justify-center rounded-full bg-neu text-slate-300 shadow-neu-sm transition-shadow hover:text-slate-100 active:shadow-neu-inset disabled:opacity-50 disabled:shadow-neu-inset"
      >
        <SendHorizontal className="size-4" />
      </button>
    </div>
  )
}
