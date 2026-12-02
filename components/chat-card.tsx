import { cn } from "@/lib/utils"

export function ChatCard({
  className,
  children,
  ...props
}: React.ComponentProps<"section">) {
  return (
    <section
      className={cn(
        "flex h-[80vh] w-full max-w-2xl flex-col rounded-[2rem] bg-neu p-6 text-foreground shadow-neu",
        className
      )}
      {...props}
    >
      {children}
    </section>
  )
}
