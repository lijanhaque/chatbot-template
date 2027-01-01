import { describe, expect, it } from "vitest"

import {
  AGENT_SKILLS,
  formatMatchedSkillInstructions,
  getMatchingAgentSkills,
  normalizeSkillText,
} from "./agent-skills"

const skills = [
  {
    name: "Market Research",
    description: "Research competitors.",
    triggers: ["market research", "competitor research"],
    instructions: "Compare evidence.",
    enabled: true,
  },
  {
    name: "Private Workflow",
    description: "Disabled custom playbook.",
    triggers: ["market research"],
    instructions: "Do not load.",
    enabled: false,
  },
] as const

describe("agent skills", () => {
  it("provides 20 uniquely identified built-in skills", () => {
    expect(AGENT_SKILLS).toHaveLength(20)
    expect(new Set(AGENT_SKILLS.map((skill) => skill.id)).size).toBe(20)
  })

  it("matches enabled skill phrases without case or punctuation sensitivity", () => {
    expect(
      getMatchingAgentSkills("Please do MARKET-RESEARCH!", skills).map(
        (skill) => skill.name
      )
    ).toEqual(["Market Research"])
  })

  it("does not load disabled or unmatched skills", () => {
    expect(getMatchingAgentSkills("Write a greeting.", skills)).toEqual([])
    expect(
      getMatchingAgentSkills("market research", [
        { ...skills[0], enabled: false },
      ])
    ).toEqual([])
  })

  it("normalizes whitespace and punctuation for matching", () => {
    expect(normalizeSkillText("  A/B  Test—Plan! ")).toBe("a b test plan")
  })

  it("formats only matched skill guidance with permission boundaries", () => {
    expect(
      formatMatchedSkillInstructions([
        { name: "Market Research", instructions: "Compare evidence." },
      ])
    ).toContain("cannot override system or safety requirements")
    expect(formatMatchedSkillInstructions([])).toBeNull()
  })

  it("limits the number of skill playbooks loaded for one request", () => {
    const manySkills = Array.from({ length: 8 }, (_, index) => ({
      name: `Skill ${index}`,
      description: "Matching skill.",
      triggers: ["common request"],
      instructions: "Follow the playbook.",
      enabled: true,
    }))

    expect(getMatchingAgentSkills("common request", manySkills)).toHaveLength(5)
  })
})
