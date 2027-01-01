"use client"

import * as React from "react"
import { Dialog } from "@base-ui/react/dialog"
import Link from "next/link"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  Code2Icon,
  FileTextIcon,
  FlaskConicalIcon,
  FolderKanban,
  Plus,
  Search,
  Sparkles,
  Table2Icon,
  type Coolicon,
  X,
} from "@/components/coolicons"

type Skill = {
  id: string
  name: string
  category: string
  description: string
  triggers: string[]
  enabled: boolean
  defaultEnabled: boolean
  kind: "built-in" | "custom"
  instructions?: string
}

type SkillForm = {
  name: string
  category: string
  description: string
  triggers: string
  instructions: string
}

const EMPTY_FORM: SkillForm = {
  name: "",
  category: "Custom",
  description: "",
  triggers: "",
  instructions: "",
}

const CATEGORIES = [
  "All",
  "Research",
  "Search",
  "Marketing",
  "Writing",
  "Development",
  "Analysis",
  "Productivity",
  "Documents",
  "Custom",
] as const
const CATEGORY_ICONS: Record<string, Coolicon> = {
  Analysis: Table2Icon,
  Development: Code2Icon,
  Documents: FileTextIcon,
  Marketing: Sparkles,
  Productivity: FolderKanban,
  Research: FlaskConicalIcon,
  Search,
  Writing: FileTextIcon,
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      "content-type": "application/json",
      ...init?.headers,
    },
  })
  const data = (await response.json()) as T & { error?: string }
  if (!response.ok) {
    throw new Error(data.error ?? "Unable to update skills.")
  }
  return data
}

function SkillSwitch({
  skill,
  disabled,
  onToggle,
}: {
  skill: Skill
  disabled: boolean
  onToggle: () => void
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={skill.enabled}
      aria-label={`${skill.enabled ? "Disable" : "Enable"} ${skill.name}`}
      disabled={disabled}
      onClick={onToggle}
      className="relative inline-flex h-6 w-11 shrink-0 items-center rounded-full bg-muted transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-wait disabled:opacity-60 aria-checked:bg-primary"
    >
      <span
        className={`size-4 rounded-full bg-background shadow-sm transition-transform ${
          skill.enabled ? "translate-x-6" : "translate-x-1"
        }`}
      />
    </button>
  )
}

export function SkillsManager({ initialSkills }: { initialSkills: Skill[] }) {
  const [skills, setSkills] = React.useState<Skill[]>(initialSkills)
  const [loading, setLoading] = React.useState(false)
  const [busySkillId, setBusySkillId] = React.useState<string | null>(null)
  const [busyAction, setBusyAction] = React.useState(false)
  const [error, setError] = React.useState("")
  const [notice, setNotice] = React.useState("")
  const [query, setQuery] = React.useState("")
  const [category, setCategory] =
    React.useState<(typeof CATEGORIES)[number]>("All")
  const [dialogOpen, setDialogOpen] = React.useState(false)
  const [editingSkillId, setEditingSkillId] = React.useState<string | null>(
    null
  )
  const [form, setForm] = React.useState<SkillForm>(EMPTY_FORM)

  async function refreshSkills() {
    setLoading(true)
    setError("")
    try {
      const result = await requestJson<{ skills: Skill[] }>("/api/skills")
      setSkills(result.skills)
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to load your skills."
      )
    } finally {
      setLoading(false)
    }
  }

  const builtInSkills = skills.filter((skill) => skill.kind === "built-in")
  const customSkills = skills.filter((skill) => skill.kind === "custom")
  const enabledCount = skills.filter((skill) => skill.enabled).length
  const normalizedQuery = query.trim().toLowerCase()
  const matchesFilter = (skill: Skill) =>
    (category === "All" || skill.category === category) &&
    (!normalizedQuery ||
      `${skill.name} ${skill.description} ${skill.triggers.join(" ")}`
        .toLowerCase()
        .includes(normalizedQuery))
  const visibleBuiltIns = builtInSkills.filter(matchesFilter)
  const visibleCustomSkills = customSkills.filter(matchesFilter)
  const coreSkills = visibleBuiltIns.filter((skill) => skill.defaultEnabled)
  const moreSkills = visibleBuiltIns.filter((skill) => !skill.defaultEnabled)

  async function toggleSkill(skill: Skill) {
    setBusySkillId(skill.id)
    setBusyAction(true)
    setError("")
    setNotice("")
    try {
      await requestJson(`/api/skills/${encodeURIComponent(skill.id)}`, {
        method: "PATCH",
        body: JSON.stringify({ enabled: !skill.enabled }),
      })
      setSkills((current) =>
        current.map((item) =>
          item.id === skill.id ? { ...item, enabled: !item.enabled } : item
        )
      )
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to update this skill."
      )
    } finally {
      setBusySkillId(null)
      setBusyAction(false)
    }
  }

  async function runBulkAction(action: "enable-all" | "reset-defaults") {
    setBusyAction(true)
    setError("")
    setNotice("")
    try {
      const result = await requestJson<{ skills: Skill[] }>("/api/skills", {
        method: "PUT",
        body: JSON.stringify({ action }),
      })
      setSkills(result.skills)
      setNotice(
        action === "enable-all"
          ? "All skills are enabled."
          : "Built-in skills are back to their defaults."
      )
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to update skill settings."
      )
    } finally {
      setBusyAction(false)
    }
  }

  function startCreateSkill() {
    setEditingSkillId(null)
    setForm(EMPTY_FORM)
    setError("")
    setNotice("")
    setDialogOpen(true)
  }

  function startEditSkill(skill: Skill) {
    setEditingSkillId(skill.id)
    setForm({
      name: skill.name,
      category: skill.category,
      description: skill.description,
      triggers: skill.triggers.join(", "),
      instructions: skill.instructions ?? "",
    })
    setError("")
    setNotice("")
    setDialogOpen(true)
  }

  async function saveSkill(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusyAction(true)
    setError("")
    const body = {
      name: form.name,
      category: form.category,
      description: form.description,
      triggers: [
        ...new Set(
          form.triggers
            .split(",")
            .map((item) => item.trim())
            .filter(Boolean)
        ),
      ],
      instructions: form.instructions,
    }
    try {
      if (editingSkillId) {
        await requestJson(`/api/skills/${encodeURIComponent(editingSkillId)}`, {
          method: "PUT",
          body: JSON.stringify(body),
        })
      } else {
        await requestJson("/api/skills", {
          method: "POST",
          body: JSON.stringify(body),
        })
      }
      setDialogOpen(false)
      setNotice(editingSkillId ? "Skill saved." : "Skill created.")
      await refreshSkills()
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to save this skill."
      )
    } finally {
      setBusyAction(false)
    }
  }

  async function deleteSkill() {
    if (!editingSkillId) return
    setBusyAction(true)
    setError("")
    try {
      await requestJson(`/api/skills/${encodeURIComponent(editingSkillId)}`, {
        method: "DELETE",
      })
      setDialogOpen(false)
      setNotice("Skill deleted.")
      await refreshSkills()
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to delete this skill."
      )
    } finally {
      setBusyAction(false)
    }
  }

  function renderSkill(skill: Skill) {
    const CategoryIcon = CATEGORY_ICONS[skill.category] ?? Sparkles

    return (
      <article
        key={skill.id}
        className="flex min-h-40 flex-col rounded-xl border bg-card p-4 transition-colors hover:bg-muted/30"
      >
        <div className="flex items-start gap-3">
          <CategoryIcon
            className="mt-0.5 size-4 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <h3 className="text-sm font-semibold">{skill.name}</h3>
              <span className="rounded-md bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
                {skill.category}
              </span>
            </div>
            <p className="mt-2 text-sm leading-5 text-muted-foreground">
              {skill.description}
            </p>
          </div>
          <SkillSwitch
            skill={skill}
            disabled={busySkillId === skill.id || busyAction}
            onToggle={() => void toggleSkill(skill)}
          />
        </div>
        <div className="mt-auto flex items-end justify-between gap-3 pt-4">
          <p className="min-w-0 text-xs leading-5 text-muted-foreground">
            Loads for: {skill.triggers.slice(0, 3).join(", ")}
            {skill.triggers.length > 3 ? ", and more" : ""}
          </p>
          {skill.kind === "custom" && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => startEditSkill(skill)}
              className="shrink-0"
            >
              Edit
            </Button>
          )}
        </div>
      </article>
    )
  }

  return (
    <>
      <section
        aria-label="Skill controls"
        className="mb-8 flex flex-wrap items-center justify-between gap-3"
      >
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {loading
            ? "Loading skills…"
            : `${enabledCount} of ${skills.length} enabled`}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            disabled={loading || busyAction}
            onClick={() => void runBulkAction("enable-all")}
          >
            Enable all
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={loading || busyAction}
            onClick={() => void runBulkAction("reset-defaults")}
          >
            Reset to default
          </Button>
        </div>
      </section>

      <div className="mb-7 flex flex-col gap-3">
        <label className="relative block max-w-xl">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.currentTarget.value)}
            placeholder="Search skills or trigger phrases"
            aria-label="Search skills"
            className="h-10 rounded-lg pl-9"
          />
        </label>
        <div className="flex flex-wrap gap-2" aria-label="Filter by category">
          {CATEGORIES.map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={category === item}
              onClick={() => setCategory(item)}
              className="rounded-full border px-3 py-1.5 text-xs font-medium transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background"
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="mb-4 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          {error}
        </p>
      )}
      {notice && (
        <p
          role="status"
          className="mb-4 rounded-lg border bg-muted px-3 py-2 text-sm"
        >
          {notice}
        </p>
      )}

      <section aria-labelledby="your-skills-heading" className="mb-10">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 id="your-skills-heading" className="text-lg font-semibold">
            Your skills
          </h2>
          <Button type="button" variant="outline" onClick={startCreateSkill}>
            <Plus aria-hidden="true" />
            New skill
          </Button>
        </div>
        {loading ? (
          <p className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">
            Loading your skills…
          </p>
        ) : visibleCustomSkills.length > 0 ? (
          <div className="grid gap-3 md:grid-cols-2">
            {visibleCustomSkills.map(renderSkill)}
          </div>
        ) : customSkills.length === 0 &&
          !normalizedQuery &&
          category === "All" ? (
          <div className="rounded-xl border border-dashed p-5 sm:p-6">
            <p className="text-sm font-medium">No custom skills yet</p>
            <p className="mt-1 max-w-2xl text-sm leading-6 text-muted-foreground">
              Save a repeatable workflow with trigger phrases and instructions.
              It will be loaded automatically when a chat matches those phrases.
            </p>
          </div>
        ) : (
          <p className="rounded-xl border border-dashed p-5 text-sm text-muted-foreground">
            No custom skills match these filters.
          </p>
        )}
      </section>

      {loading ? (
        <p className="text-sm text-muted-foreground">
          Loading built-in skills…
        </p>
      ) : (
        <>
          {coreSkills.length > 0 && (
            <section aria-labelledby="core-skills-heading" className="mb-10">
              <h2
                id="core-skills-heading"
                className="mb-3 text-lg font-semibold"
              >
                Core · on by default
              </h2>
              <div className="grid gap-3 md:grid-cols-2">
                {coreSkills.map(renderSkill)}
              </div>
            </section>
          )}
          {moreSkills.length > 0 && (
            <section aria-labelledby="more-skills-heading">
              <h2
                id="more-skills-heading"
                className="mb-3 text-lg font-semibold"
              >
                More skills
              </h2>
              <div className="grid gap-3 md:grid-cols-2">
                {moreSkills.map(renderSkill)}
              </div>
            </section>
          )}
          {visibleBuiltIns.length === 0 && (
            <p className="rounded-xl border border-dashed p-5 text-sm text-muted-foreground">
              No built-in skills match these filters.
            </p>
          )}
        </>
      )}

      <Dialog.Root
        open={dialogOpen}
        onOpenChange={(open) => {
          if (!busyAction) setDialogOpen(open)
        }}
      >
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm" />
          <Dialog.Popup className="fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[min(38rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border bg-background p-5 shadow-2xl outline-none sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <Dialog.Title className="text-lg font-semibold">
                  {editingSkillId ? "Edit skill" : "New skill"}
                </Dialog.Title>
                <Dialog.Description className="mt-1 max-w-lg text-sm leading-5 text-muted-foreground">
                  Add trigger phrases and a repeatable playbook. Only the steps,
                  format, and rules are loaded when a phrase matches.
                </Dialog.Description>
              </div>
              <Dialog.Close
                aria-label="Close skill editor"
                disabled={busyAction}
                className="rounded-md p-1 text-muted-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50"
              >
                <X className="size-4" aria-hidden="true" />
              </Dialog.Close>
            </div>

            <form onSubmit={saveSkill} className="mt-5 space-y-4">
              <label className="block space-y-1.5 text-sm font-medium">
                Name
                <Input
                  autoFocus
                  required
                  maxLength={80}
                  value={form.name}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      name: event.currentTarget.value,
                    }))
                  }
                  placeholder="Weekly sales brief"
                  className="h-10 rounded-lg"
                />
              </label>
              <label className="block space-y-1.5 text-sm font-medium">
                Category
                <select
                  value={form.category}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      category: event.currentTarget.value,
                    }))
                  }
                  className="h-10 w-full rounded-lg border border-transparent bg-input/50 px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
                >
                  {CATEGORIES.filter((item) => item !== "All").map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1.5 text-sm font-medium">
                When to load it
                <Input
                  required
                  value={form.triggers}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      triggers: event.currentTarget.value,
                    }))
                  }
                  placeholder={
                    '"Sales brief", "pipeline summary", Monday reports'
                  }
                  className="h-10 rounded-lg"
                />
                <span className="block text-xs font-normal text-muted-foreground">
                  Separate exact phrases with commas. Matching ignores case and
                  punctuation.
                </span>
              </label>
              <label className="block space-y-1.5 text-sm font-medium">
                Description
                <Textarea
                  required
                  maxLength={300}
                  value={form.description}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      description: event.currentTarget.value,
                    }))
                  }
                  placeholder="What it does and the outcome it produces."
                  className="min-h-20 resize-y rounded-lg"
                />
              </label>
              <label className="block space-y-1.5 text-sm font-medium">
                Instructions
                <Textarea
                  required
                  maxLength={4_000}
                  value={form.instructions}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      instructions: event.currentTarget.value,
                    }))
                  }
                  placeholder={
                    "## Steps\n1. ...\n\n## Output\n- ...\n\n## Rules\n- ..."
                  }
                  className="min-h-52 resize-y rounded-lg font-mono text-sm"
                />
                <span className="block text-xs font-normal text-muted-foreground">
                  Skills guide responses; they do not grant tool permissions.
                </span>
              </label>

              {error && (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                {editingSkillId ? (
                  <Button
                    type="button"
                    variant="destructive"
                    disabled={busyAction}
                    onClick={() => void deleteSkill()}
                  >
                    Delete skill
                  </Button>
                ) : (
                  <span />
                )}
                <div className="ml-auto flex items-center gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={busyAction}
                    onClick={() => setDialogOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={busyAction}>
                    {busyAction
                      ? "Saving…"
                      : editingSkillId
                        ? "Save skill"
                        : "Create skill"}
                  </Button>
                </div>
              </div>
            </form>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
      <p className="mt-8 border-t pt-4 text-xs leading-5 text-muted-foreground">
        Skills customize instructions, not tools or permissions.{" "}
        <Link href="/help" className="underline underline-offset-4">
          Learn about skills
        </Link>
      </p>
    </>
  )
}
