import { z } from "zod"

import { getSession } from "@/lib/auth/session"
import {
  createCustomSkill,
  CustomSkillError,
  listUserSkills,
  resetUserSkillDefaults,
  setAllUserSkillsEnabled,
} from "@/lib/ai/user-skills"
import { readJsonBody } from "@/lib/http/read-json-body"

const skillSchema = z.object({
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

const bulkActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("enable-all") }),
  z.object({ action: z.literal("reset-defaults") }),
])

export async function GET(request: Request) {
  const session = await getSession(request.headers)
  if (!session) {
    return Response.json({ error: "Authentication required." }, { status: 401 })
  }

  return Response.json({ skills: await listUserSkills(session.user.id) })
}

export async function POST(request: Request) {
  const session = await getSession(request.headers)
  if (!session) {
    return Response.json({ error: "Authentication required." }, { status: 401 })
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
  const parsed = skillSchema.safeParse(body.value)
  if (!parsed.success) {
    return Response.json({ error: "Invalid skill details." }, { status: 400 })
  }

  try {
    const skill = await createCustomSkill(session.user.id, parsed.data)
    return Response.json({ skill }, { status: 201 })
  } catch (error) {
    if (error instanceof CustomSkillError) {
      return Response.json(
        {
          error:
            error.code === "limit"
              ? "You can save up to 30 custom skills."
              : "A skill with this name already exists.",
        },
        { status: 409 }
      )
    }
    throw error
  }
}

export async function PUT(request: Request) {
  const session = await getSession(request.headers)
  if (!session) {
    return Response.json({ error: "Authentication required." }, { status: 401 })
  }

  const body = await readJsonBody(request, 1_000)
  if (!body.ok) {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 })
  }
  const parsed = bulkActionSchema.safeParse(body.value)
  if (!parsed.success) {
    return Response.json({ error: "Invalid skills action." }, { status: 400 })
  }

  if (parsed.data.action === "enable-all") {
    await setAllUserSkillsEnabled(session.user.id)
  } else {
    await resetUserSkillDefaults(session.user.id)
  }

  return Response.json({ skills: await listUserSkills(session.user.id) })
}
