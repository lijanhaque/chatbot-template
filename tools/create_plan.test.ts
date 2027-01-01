import { describe, expect, it } from "vitest"

import { createPlanSchema } from "./create_plan"

const plan = {
  title: "Ship the feature",
  objective: "Deliver a tested feature.",
  successCriteria: ["The feature works as requested."],
  steps: [
    {
      id: "implement",
      action: "Implement the feature.",
      dependsOn: [],
      verification: "Type-check the changed code.",
    },
    {
      id: "validate",
      action: "Run the focused checks.",
      dependsOn: ["implement"],
      verification: "All focused checks pass.",
    },
  ],
  risks: [],
}

describe("createPlanSchema", () => {
  it("accepts ordered plans with dependencies on earlier steps", () => {
    expect(createPlanSchema.safeParse(plan).success).toBe(true)
  })

  it("rejects dependencies that refer to later or missing steps", () => {
    expect(
      createPlanSchema.safeParse({
        ...plan,
        steps: [
          { ...plan.steps[0], dependsOn: ["validate"] },
          plan.steps[1],
        ],
      }).success
    ).toBe(false)
  })

  it("rejects duplicate step IDs", () => {
    expect(
      createPlanSchema.safeParse({
        ...plan,
        steps: [plan.steps[0], { ...plan.steps[1], id: "implement" }],
      }).success
    ).toBe(false)
  })
})
