import type { ReactNode } from "react"
import Link from "next/link"

import {
  CircleHelp,
  FolderKanban,
  MessageSquare,
  PanelLeftOpen,
  Settings,
  Sparkles,
} from "@/components/coolicons"
import { cn } from "@/lib/shared/utils"

const navigation = [
  { id: "workspace", label: "Workspace", href: "/", icon: MessageSquare },
  { id: "projects", label: "Projects", href: "/projects", icon: FolderKanban },
  { id: "skills", label: "Skills", href: "/skills", icon: Sparkles },
  { id: "settings", label: "Settings", href: "/settings", icon: Settings },
] as const

type WorkspaceSection = (typeof navigation)[number]["id"]

function NavigationLinks({
  activeSection,
}: {
  activeSection: WorkspaceSection
}) {
  return (
    <>
      {navigation.map((item) => {
        const Icon = item.icon
        const active = item.id === activeSection

        return (
          <Link
            key={item.id}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              active
                ? "bg-muted font-medium text-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            <Icon className="size-4 shrink-0" aria-hidden="true" />
            {item.label}
          </Link>
        )
      })}
    </>
  )
}

export function WorkspaceShell({
  activeSection,
  children,
}: {
  activeSection: WorkspaceSection
  children: ReactNode
}) {
  return (
    <div className="flex h-full min-h-0 w-full">
      <aside className="hidden h-full w-72 shrink-0 flex-col border-r bg-background md:flex">
        <div className="flex h-16 shrink-0 items-center border-b px-5">
          <Link href="/" className="flex items-center gap-2.5 font-semibold">
            <span className="vertix-mark" aria-hidden="true">
              V
            </span>
            <span className="vertix-wordmark text-xl">Vertix</span>
          </Link>
        </div>
        <div className="p-4">
          <Link
            href="/"
            className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-primary px-3 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            New chat
          </Link>
        </div>
        <nav aria-label="Workspace" className="space-y-1 px-3">
          <NavigationLinks activeSection={activeSection} />
        </nav>
        <div className="mt-auto border-t p-4">
          <Link
            href="/help"
            className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <CircleHelp className="size-4" aria-hidden="true" />
            Help
          </Link>
        </div>
      </aside>

      <main className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center justify-between border-b bg-background px-4 md:hidden">
          <Link href="/" className="flex items-center gap-2 font-semibold">
            <span className="vertix-mark size-7 text-sm" aria-hidden="true">
              V
            </span>
            <span className="vertix-wordmark">Vertix</span>
          </Link>
          <details className="group relative">
            <summary
              aria-label="Open workspace navigation"
              className="flex size-9 cursor-pointer list-none items-center justify-center rounded-lg border text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden"
            >
              <PanelLeftOpen className="size-4" aria-hidden="true" />
            </summary>
            <nav
              aria-label="Workspace"
              className="absolute top-11 right-0 z-30 min-w-52 rounded-xl border bg-popover p-2 text-popover-foreground shadow-xl"
            >
              <NavigationLinks activeSection={activeSection} />
              <Link
                href="/help"
                className="mt-1 flex items-center gap-3 rounded-lg border-t px-3 py-2.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <CircleHelp className="size-4 shrink-0" aria-hidden="true" />
                Help
              </Link>
            </nav>
          </details>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
      </main>
    </div>
  )
}
