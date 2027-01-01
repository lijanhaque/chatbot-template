import { z } from "zod"

import { getSession } from "@/lib/auth/session"
import { AGENT_SKILLS } from "@/lib/ai/agent-skills"
import {
  CustomSkillError,
  deleteCustomSkill,
  setUserSkillEnabled,
  updateCustomSkill,
} from "@/lib/ai/user-skills"
import { readJsonBody } from "@/lib/http/read-json-body"

const skillIdSchema = z.string().min(1).max(80)
const customSkillIdSchema = z.string().uuid()
const enabledSchema = z.object({ enabled: z.boolean() })
const customSkillSchema = z.object({
  name: z.string().trim().min(1).max(80),
  category: z.enum([
    "Research",
    "Search",
    "Marketing",
    "Writing",
    "Development",
    "Analysis",
    "Productivity",
    "Documents",
    "Custom",
  ]),
  description: z.string().trim().min(1).max(300),
  triggers: z
    .array(z.string().trim().min(2).max(64))
    .min(1)
    .max(12)
    .refine(
      (triggers) =>
        new Set(triggers.map((trigger) => trigger.toLowerCase())).size ===
        triggers.length
    ),
  instructions: z.string().trim().min(1).max(4_000),
})

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ skillId: string }> }
) {
  const session = await getSession(request.headers)
  if (!session) {
    return Response.json({ error: "Authentication required." }, { status: 401 })
  }

  const { skillId } = await params
  const isBuiltIn = AGENT_SKILLS.some((skill) => skill.id === skillId)
  if (
    !skillIdSchema.safeParse(skillId).success ||
    (!isBuiltIn && !customSkillIdSchema.safeParse(skillId).success)
  ) {
    return Response.json({ error: "Invalid skill ID." }, { status: 400 })
  }

  const body = await readJsonBody(request, 1_000)
  if (!body.ok) {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 })
  }
  const parsed = enabledSchema.safeParse(body.value)
  if (!parsed.success) {
    return Response.json({ error: "Invalid skill setting." }, { status: 400 })
  }

  const updated = await setUserSkillEnabled(
    session.user.id,
    skillId,
    parsed.data.enabled
  )
  if (!updated) {
    return Response.json({ error: "Skill not found." }, { status: 404 })
  }
  return Response.json({ success: true })
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ skillId: string }> }
) {
  const session = await getSession(request.headers)
  if (!session) {
    return Response.json({ error: "Authentication required." }, { status: 401 })
  }

  const { skillId } = await params
  if (
    !customSkillIdSchema.safeParse(skillId).success ||
    AGENT_SKILLS.some((skill) => skill.id === skillId)
  ) {
    return Response.json({ error: "Custom skill not found." }, { status: 404 })
  }

  const body = await readJsonBody(request, 12_000)
  if (!body.ok) {
    return Response.json(
      {
        error:
          body.reason === "too-large"
            ? "Skill details are too large."
            : "Invalid JSON body.",
      },
      { status: body.reason === "too-large" ? 413 : 400 }
    )
  }
  const parsed = customSkillSchema.safeParse(body.value)
  if (!parsed.success) {
    return Response.json({ error: "Invalid skill details." }, { status: 400 })
  }

  try {
    const skill = await updateCustomSkill(session.user.id, skillId, parsed.data)
    if (!skill) {
      return Response.json(
        { error: "Custom skill not found." },
        { status: 404 }
      )
    }
    return Response.json({ skill })
  } catch (error) {
    if (error instanceof CustomSkillError) {
      return Response.json(
        { error: "A skill with this name already exists." },
        { status: 409 }
      )
    }
    throw error
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ skillId: string }> }
) {
  const session = await getSession(request.headers)
  if (!session) {
    return Response.json({ error: "Authentication required." }, { status: 401 })
  }

  const { skillId } = await params
  if (
    !customSkillIdSchema.safeParse(skillId).success ||
    AGENT_SKILLS.some((skill) => skill.id === skillId)
  ) {
    return Response.json({ error: "Custom skill not found." }, { status: 404 })
  }

  const deleted = await deleteCustomSkill(session.user.id, skillId)
  if (!deleted) {
    return Response.json({ error: "Custom skill not found." }, { status: 404 })
  }
  return Response.json({ success: true })
}
