import { FOCUS } from "@/components/times/ui"
import { cn } from "@/lib/utils"

/**
 * Título de sección centrado con filete grueso debajo y enlace a la derecha,
 * como «WORLD NEWS · VIEW ALL »» en la referencia.
 */
export function SectionTitle({
  id,
  children,
  link,
}: {
  id: string
  children: React.ReactNode
  link?: { href: string; label: string }
}) {
  return (
    <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-3 border-b-2 border-ink pb-2">
      <span aria-hidden />
      <h2
        id={id}
        className="font-display text-[clamp(2rem,5vw,3.5rem)] leading-none font-bold tracking-tight text-ink uppercase"
      >
        {children}
      </h2>
      {link ? (
        <a
          href={link.href}
          className={cn(
            "hidden justify-self-end pb-1 font-display sm:block text-[11px] tracking-[0.14em] text-ink uppercase hover:underline hover:underline-offset-4",
            FOCUS
          )}
        >
          {link.label} »
        </a>
      ) : (
        <span aria-hidden />
      )}
    </div>
  )
}
