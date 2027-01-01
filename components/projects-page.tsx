"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Dialog } from "@base-ui/react/dialog"
import {
  Check,
  ChevronRight,
  FolderKanban,
  MoreHorizontal,
  Plus,
  Trash,
  X,
} from "@/components/coolicons"
import { WorkspaceShell } from "@/components/workspace-shell"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

import type { ProjectRecord } from "@/lib/projects/projects"

function ProjectListItem({
  project,
  isSelected,
  selectionMode,
  onSelect,
  onDelete,
}: {
  project: ProjectRecord
  isSelected: boolean
  selectionMode: boolean
  onSelect: () => void
  onDelete: () => void
}) {
  const [menuOpen, setMenuOpen] = React.useState(false)
  const holdTimer = React.useRef<number | null>(null)
  const suppressClick = React.useRef(false)

  function clearHoldTimer() {
    if (holdTimer.current !== null) {
      window.clearTimeout(holdTimer.current)
      holdTimer.current = null
    }
  }

  function startHold(event: React.PointerEvent<HTMLAnchorElement>) {
    if (event.pointerType === "mouse" && event.button !== 0) return

    clearHoldTimer()
    holdTimer.current = window.setTimeout(() => {
      suppressClick.current = true
      onSelect()
    }, 550)
  }

  React.useEffect(
    () => () => {
      if (holdTimer.current !== null) window.clearTimeout(holdTimer.current)
    },
    []
  )

  return (
    <li className="group flex items-center gap-1">
      <Link
        href={`/projects/${project.id}`}
        onPointerDown={startHold}
        onPointerUp={clearHoldTimer}
        onPointerCancel={clearHoldTimer}
        onPointerLeave={clearHoldTimer}
        onContextMenu={(event) => {
          event.preventDefault()
          clearHoldTimer()
          onSelect()
        }}
        onClick={(event) => {
          if (suppressClick.current) {
            suppressClick.current = false
            event.preventDefault()
            return
          }
          if (selectionMode) {
            event.preventDefault()
            onSelect()
          }
        }}
        aria-label={`${selectionMode ? (isSelected ? "Deselect" : "Select") : "Open"} project ${project.name}`}
        className={`flex min-h-20 min-w-0 flex-1 touch-manipulation items-center gap-4 py-4 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring ${
          isSelected ? "text-primary" : ""
        }`}
      >
        <span
          className={`inline-flex size-10 shrink-0 items-center justify-center rounded-md ${
            isSelected
              ? "bg-primary text-primary-foreground"
              : "bg-muted text-foreground"
          }`}
        >
          {isSelected ? (
            <Check className="size-5" aria-hidden="true" />
          ) : (
            <FolderKanban className="size-5" aria-hidden="true" />
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold">
            {project.name}
          </span>
          <span className="mt-1 block text-xs text-muted-foreground">
            {project.memoryMode === "project"
              ? "Sources and project chat memory"
              : "Project sources only"}
          </span>
        </span>
        {!selectionMode && (
          <ChevronRight
            className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        )}
      </Link>
      <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
        <DropdownMenuTrigger
          render={
            <button
              type="button"
              aria-label={`Options for ${project.name}`}
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <MoreHorizontal className="size-4" aria-hidden="true" />
            </button>
          }
        />
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuItem onClick={onSelect}>
            {isSelected ? "Clear selection" : "Select project"}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onDelete} variant="destructive">
            <Trash aria-hidden="true" />
            Delete project
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  )
}

export function ProjectsPage({
  initialProjects,
}: {
  initialProjects: ProjectRecord[]
}) {
  const router = useRouter()
  const [projects, setProjects] = React.useState(initialProjects)
  const [selectedProjectId, setSelectedProjectId] = React.useState<
    string | null
  >(null)
  const [isCreating, setIsCreating] = React.useState(false)
  const [name, setName] = React.useState("")
  const [memoryMode, setMemoryMode] = React.useState<"sources" | "project">(
    "sources"
  )
  const [error, setError] = React.useState("")
  const [isSaving, setIsSaving] = React.useState(false)
  const [deleteTargetId, setDeleteTargetId] = React.useState<string | null>(
    null
  )
  const [deleteName, setDeleteName] = React.useState("")
  const [deleteError, setDeleteError] = React.useState("")
  const [isDeleting, setIsDeleting] = React.useState(false)
  const selectedProject = projects.find(
    (project) => project.id === selectedProjectId
  )
  const deleteTarget = projects.find((project) => project.id === deleteTargetId)

  async function createProject(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError("")
    setIsSaving(true)
    try {
      const response = await fetch("/api/projects", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, memoryMode }),
      })
      const result = (await response.json()) as {
        project?: ProjectRecord
        error?: string
      }
      if (!response.ok || !result.project) {
        throw new Error(result.error ?? "Unable to create project.")
      }
      setProjects((current) => [result.project!, ...current])
      router.push(`/projects/${result.project.id}`)
    } catch (createError) {
      setError(
        createError instanceof Error
          ? createError.message
          : "Unable to create project."
      )
    } finally {
      setIsSaving(false)
    }
  }

  async function deleteProject() {
    if (!deleteTarget || deleteName !== deleteTarget.name) return

    setDeleteError("")
    setIsDeleting(true)
    try {
      const response = await fetch(`/api/projects/${deleteTarget.id}`, {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: deleteName }),
      })
      const result = (await response.json()) as { error?: string }
      if (!response.ok) {
        throw new Error(result.error ?? "Unable to delete project.")
      }

      setProjects((current) =>
        current.filter((project) => project.id !== deleteTarget.id)
      )
      setSelectedProjectId(null)
      setDeleteTargetId(null)
      setDeleteName("")
    } catch (deleteProjectError) {
      setDeleteError(
        deleteProjectError instanceof Error
          ? deleteProjectError.message
          : "Unable to delete project."
      )
    } finally {
      setIsDeleting(false)
    }
  }

  function openDeleteDialog(project: ProjectRecord) {
    setDeleteTargetId(project.id)
    setDeleteName("")
    setDeleteError("")
  }

  function closeDeleteDialog(open: boolean) {
    if (open || isDeleting) return
    setDeleteTargetId(null)
    setDeleteName("")
    setDeleteError("")
  }

  return (
    <WorkspaceShell activeSection="projects">
      <section className="mx-auto w-full max-w-5xl px-5 py-8 sm:px-8 sm:py-12">
        <header className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b pb-6">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">Projects</h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">
              Keep conversations, source files, and connected tools together.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsCreating(true)}
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <Plus className="size-4" aria-hidden="true" />
            New project
          </button>
        </header>

        {isCreating && (
          <form
            onSubmit={createProject}
            className="mb-8 max-w-2xl border-y py-5"
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold">Create a project</h2>
              <button
                type="button"
                aria-label="Close project form"
                onClick={() => setIsCreating(false)}
                className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>
            <label className="mb-4 block text-sm font-medium">
              Project name
              <input
                autoFocus
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={80}
                required
                placeholder="e.g. Product launch"
                className="mt-1.5 h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </label>
            <label className="mb-4 block text-sm font-medium">
              Chat memory
              <select
                value={memoryMode}
                onChange={(event) =>
                  setMemoryMode(event.target.value as "sources" | "project")
                }
                className="mt-1.5 h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="sources">Use project sources only</option>
                <option value="project">
                  Use sources and chats in this project
                </option>
              </select>
            </label>
            {error && (
              <p role="alert" className="mb-3 text-sm text-destructive">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={isSaving || !name.trim()}
              className="inline-flex h-9 items-center gap-2 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground disabled:opacity-50"
            >
              <Plus className="size-4" aria-hidden="true" />
              {isSaving ? "Creating..." : "Create project"}
            </button>
          </form>
        )}

        {projects.length === 0 ? (
          <div className="max-w-2xl border-y py-12 text-center">
            <FolderKanban
              className="mx-auto mb-3 size-8 text-muted-foreground"
              aria-hidden="true"
            />
            <h2 className="text-base font-medium">No projects yet</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Create a project to start a focused workspace.
            </p>
          </div>
        ) : (
          <>
            {selectedProject && (
              <div className="mb-3 flex max-w-3xl flex-col items-stretch gap-3 rounded-lg border bg-muted/40 px-3 py-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="min-w-0 truncate text-sm" aria-live="polite">
                  Selected:{" "}
                  <span className="font-medium">{selectedProject.name}</span>
                </p>
                <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                  <button
                    type="button"
                    onClick={() => openDeleteDialog(selectedProject)}
                    className="text-destructive-foreground inline-flex h-8 items-center gap-1.5 rounded-md bg-destructive px-2.5 text-sm font-medium hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    <Trash className="size-4" aria-hidden="true" />
                    Delete project
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedProjectId(null)}
                    className="inline-flex h-8 items-center rounded-md px-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
            <ul className="max-w-3xl divide-y border-y">
              {projects.map((project) => (
                <ProjectListItem
                  key={project.id}
                  project={project}
                  isSelected={selectedProjectId === project.id}
                  selectionMode={selectedProjectId !== null}
                  onSelect={() =>
                    setSelectedProjectId((current) =>
                      current === project.id ? null : project.id
                    )
                  }
                  onDelete={() => openDeleteDialog(project)}
                />
              ))}
            </ul>
          </>
        )}
        <Dialog.Root
          open={deleteTarget !== undefined}
          onOpenChange={closeDeleteDialog}
        >
          <Dialog.Portal>
            <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm data-ending-style:opacity-0 data-starting-style:opacity-0" />
            <Dialog.Popup className="fixed top-1/2 left-1/2 z-50 w-[min(28rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 rounded-xl border bg-background p-5 shadow-2xl outline-none">
              <Dialog.Title className="text-lg font-semibold">
                Delete project?
              </Dialog.Title>
              <Dialog.Description className="mt-2 text-sm leading-relaxed text-muted-foreground">
                This permanently deletes the project, its conversations, and its
                source files. Type{" "}
                <span className="font-medium text-foreground">
                  {deleteTarget?.name}
                </span>{" "}
                to confirm.
              </Dialog.Description>
              <label className="mt-5 block text-sm font-medium">
                Project name
                <input
                  autoFocus
                  value={deleteName}
                  onChange={(event) => setDeleteName(event.target.value)}
                  disabled={isDeleting}
                  autoComplete="off"
                  className="mt-1.5 h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                />
              </label>
              {deleteError && (
                <p role="alert" className="mt-3 text-sm text-destructive">
                  {deleteError}
                </p>
              )}
              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => closeDeleteDialog(false)}
                  className="inline-flex h-9 items-center rounded-md border px-3 text-sm font-medium hover:bg-muted disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isDeleting || deleteName !== deleteTarget?.name}
                  onClick={() => void deleteProject()}
                  className="text-destructive-foreground inline-flex h-9 items-center gap-2 rounded-md bg-destructive px-3 text-sm font-medium hover:opacity-90 disabled:opacity-50"
                >
                  <Trash className="size-4" aria-hidden="true" />
                  {isDeleting ? "Deleting..." : "Delete project"}
                </button>
              </div>
            </Dialog.Popup>
          </Dialog.Portal>
        </Dialog.Root>
      </section>
    </WorkspaceShell>
  )
}
