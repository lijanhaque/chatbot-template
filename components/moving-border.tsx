"use client"

import * as React from "react"

import { cn } from "@/lib/shared/utils"

export function MovingBorder({
  children,
  className,
  duration,
}: {
  children: React.ReactNode
  className?: string
  duration?: number
}) {
  return (
    <div
      className={cn(
        "group relative inline-flex rounded-2xl p-[1.5px]",
        className
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden rounded-[1.4rem]"
      >
        <div
          className="absolute left-1/2 top-1/2 size-[200%] origin-left -translate-x-1/2 -translate-y-1/2 animate-[spin_6s_linear_infinite]"
          style={{ animationDuration: `${duration ?? 6}s` }}
        >
          <div className="absolute inset-0 rounded-[1.4rem] bg-[conic-gradient(from_0deg,transparent_0%,#10b981_25%,#22d3ee_50%,transparent_75%)]" />
        </div>
      </div>
      <div className="relative flex items-stretch rounded-2xl">{children}</div>
    </div>
  )
}
