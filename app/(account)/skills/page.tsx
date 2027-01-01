import type { Metadata } from "next"
import { headers } from "next/headers"
import { redirect } from "next/navigation"

import { SkillsManager } from "@/components/skills-manager"
import { WorkspaceShell } from "@/components/workspace-shell"
import { getSession } from "@/lib/auth/session"
import { listUserSkills } from "@/lib/ai/user-skills"

export const metadata: Metadata = {
  title: "Skills | Vertix",
  description:
    "Manage the reusable research, writing, marketing, and development skills Vertix loads for your requests.",
}

export default async function SkillsPage() {
  const session = await getSession(await headers())
  if (!session) redirect("/login")
  const skills = await listUserSkills(session.user.id)
  const initialSkills = skills.map((skill) =>
    skill.kind === "built-in"
      ? {
          id: skill.id,
          name: skill.name,
          category: skill.category,
          description: skill.description,
          triggers: skill.triggers,
          enabled: skill.enabled,
          defaultEnabled: skill.defaultEnabled,
          kind: skill.kind,
        }
      : skill
  )

  return (
    <WorkspaceShell activeSection="skills">
      <section className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8 sm:py-12">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b pb-6">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">Skills</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
              Enable a skill once. Vertix will load it when your request matches
              its trigger phrases, in regular chat and Agent mode.
            </p>
          </div>
        </header>
        <SkillsManager initialSkills={initialSkills} />
      </section>
    </WorkspaceShell>
  )
}
