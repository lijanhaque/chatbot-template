import Link from "next/link"

import { cn } from "@/lib/shared/utils"

export function VertixLogo({
  className,
  dotClassName,
}: {
  className?: string
  dotClassName?: string
}) {
  return (
    <Link
      href="/"
      aria-label="Vertix home"
      className={cn(
        "group inline-flex w-fit items-center gap-2.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        className
      )}
    >
      <span
        className={cn(
          "relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-emerald-400 via-teal-500 to-cyan-600 text-base font-extrabold text-white shadow-lg shadow-emerald-500/25 transition-transform duration-500 group-hover:scale-105",
          dotClassName
        )}
      >
        <span
          aria-hidden="true"
          className="absolute -top-1/2 -left-1/2 h-[220%] w-[220%] -translate-y-1/2 animate-[shimmer_2.4s_ease-in-out_infinite] bg-gradient-to-r from-transparent via-white/70 to-transparent opacity-0 group-hover:opacity-100"
        />
        V
      </span>
      <span className="text-lg font-semibold tracking-tight">Vertix</span>
    </Link>
  )
}