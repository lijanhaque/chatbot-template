import { and, eq, inArray, sql } from "drizzle-orm"

import { db } from "@/db"
import { customSkills, userSkillPreferences } from "@/db/schema"
import {
  AGENT_SKILLS,
  formatMatchedSkillInstructions,
  getMatchingAgentSkills,
  normalizeSkillText,
} from "@/lib/ai/agent-skills"

const MAX_CUSTOM_SKILLS = 30

export type CustomSkillInput = {
  name: string
  category: string
  description: string
  triggers: string[]
  instructions: string
}

export class CustomSkillError extends Error {
  constructor(public readonly code: "limit" | "duplicate") {
    super(code)
  }
}

export async function listUserSkills(userId: string) {
  const [preferences, personalSkills] = await Promise.all([
    db
      .select({
        skillId: userSkillPreferences.skillId,
        enabled: userSkillPreferences.enabled,
      })
      .from(userSkillPreferences)
      .where(eq(userSkillPreferences.userId, userId)),
    db.select().from(customSkills).where(eq(customSkills.userId, userId)),
  ])
  const enabledOverrides = new Map(
    preferences.map((preference) => [preference.skillId, preference.enabled])
  )

  const builtInSkills = AGENT_SKILLS.map((skill) => ({
    id: skill.id,
    name: skill.name,
    category: skill.category,
    description: skill.description,
    triggers: [...skill.triggers],
    instructions: skill.instructions,
    enabled: enabledOverrides.get(skill.id) ?? skill.defaultEnabled,
    defaultEnabled: skill.defaultEnabled,
    kind: "built-in" as const,
  }))
  const custom = personalSkills.map((skill) => ({
    id: skill.id,
    name: skill.name,
    category: skill.category,
    description: skill.description,
    triggers: skill.triggers,
    instructions: skill.instructions,
    enabled: skill.enabled,
    defaultEnabled: false,
    kind: "custom" as const,
    createdAt: skill.createdAt,
    updatedAt: skill.updatedAt,
  }))

  return [...builtInSkills, ...custom]
}

export async function getMatchedUserSkillInstructions(
  userId: string,
  query: string
) {
  if (!normalizeSkillText(query)) return null
  const skills = await listUserSkills(userId)
  const matched = getMatchingAgentSkills(query, skills)
  return formatMatchedSkillInstructions(matched)
}

export async function setUserSkillEnabled(
  userId: string,
  skillId: string,
  enabled: boolean
) {
  if (AGENT_SKILLS.some((skill) => skill.id === skillId)) {
    await db
      .insert(userSkillPreferences)
      .values({ userId, skillId, enabled })
      .onConflictDoUpdate({
        target: [userSkillPreferences.userId, userSkillPreferences.skillId],
        set: { enabled, updatedAt: new Date() },
      })
    return true
  }

  const updated = await db
    .update(customSkills)
    .set({ enabled, updatedAt: new Date() })
    .where(and(eq(customSkills.id, skillId), eq(customSkills.userId, userId)))
    .returning({ id: customSkills.id })
  return updated.length > 0
}

export async function setAllUserSkillsEnabled(userId: string) {
  const updatedAt = new Date()
  await db.transaction(async (transaction) => {
    await transaction
      .insert(userSkillPreferences)
      .values(
        AGENT_SKILLS.map((skill) => ({
          userId,
          skillId: skill.id,
          enabled: true,
          updatedAt,
        }))
      )
      .onConflictDoUpdate({
        target: [userSkillPreferences.userId, userSkillPreferences.skillId],
        set: { enabled: true, updatedAt },
      })
    await transaction
      .update(customSkills)
      .set({ enabled: true, updatedAt })
      .where(eq(customSkills.userId, userId))
  })
}

export async function resetUserSkillDefaults(userId: string) {
  const builtInIds = AGENT_SKILLS.map((skill) => skill.id)
  await db
    .delete(userSkillPreferences)
    .where(
      and(
        eq(userSkillPreferences.userId, userId),
        inArray(userSkillPreferences.skillId, builtInIds)
      )
    )
}

export async function createCustomSkill(
  userId: string,
  input: CustomSkillInput
) {
  const [existingSkills, duplicate] = await Promise.all([
    db
      .select({ id: customSkills.id })
      .from(customSkills)
      .where(eq(customSkills.userId, userId))
      .limit(MAX_CUSTOM_SKILLS),
    db
      .select({ id: customSkills.id })
      .from(customSkills)
      .where(
        and(
          eq(customSkills.userId, userId),
          sql`lower(${customSkills.name}) = lower(${input.name})`
        )
      )
      .limit(1),
  ])
  if (existingSkills.length >= MAX_CUSTOM_SKILLS) {
    throw new CustomSkillError("limit")
  }
  if (duplicate.length > 0) {
    throw new CustomSkillError("duplicate")
  }

  const [skill] = await db
    .insert(customSkills)
    .values({ userId, ...input })
    .returning()
  return skill
}

export async function updateCustomSkill(
  userId: string,
  skillId: string,
  input: CustomSkillInput
) {
  const duplicate = await db
    .select({ id: customSkills.id })
    .from(customSkills)
    .where(
      and(
        eq(customSkills.userId, userId),
        sql`lower(${customSkills.name}) = lower(${input.name})`,
        sql`${customSkills.id} <> ${skillId}`
      )
    )
    .limit(1)
  if (duplicate.length > 0) {
    throw new CustomSkillError("duplicate")
  }

  const result = await db
    .update(customSkills)
    .set({ ...input, updatedAt: new Date() })
    .where(and(eq(customSkills.id, skillId), eq(customSkills.userId, userId)))
    .returning()
  return result[0]
}

export async function deleteCustomSkill(userId: string, skillId: string) {
  const deleted = await db
    .delete(customSkills)
    .where(and(eq(customSkills.id, skillId), eq(customSkills.userId, userId)))
    .returning({ id: customSkills.id })
  return deleted.length > 0
}
