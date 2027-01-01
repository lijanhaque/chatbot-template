import { tool } from "ai"
import { z } from "zod"

export const createPlanSchema = z
  .object({
    title: z.string().min(1).max(120),
    objective: z.string().min(1).max(500),
    successCriteria: z.array(z.string().min(1).max(300)).min(1).max(5),
    steps: z
      .array(
        z.object({
          id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
          action: z.string().min(1).max(500),
          dependsOn: z.array(z.string()).max(5),
          verification: z.string().min(1).max(300),
        })
      )
      .min(1)
      .max(12),
    risks: z.array(z.string().min(1).max(300)).max(6),
  })
  .superRefine((plan, context) => {
    const previousStepIds = new Set<string>()

    plan.steps.forEach((step, index) => {
      if (previousStepIds.has(step.id)) {
        context.addIssue({
          code: "custom",
          message: "Step IDs must be unique.",
          path: ["steps", index, "id"],
        })
      }

      const dependencies = new Set<string>()
      for (const dependency of step.dependsOn) {
        if (dependencies.has(dependency)) {
          context.addIssue({
            code: "custom",
            message: "Step dependencies must be unique.",
            path: ["steps", index, "dependsOn"],
          })
        }
        if (!previousStepIds.has(dependency)) {
          context.addIssue({
            code: "custom",
            message: "Dependencies must refer to an earlier step.",
            path: ["steps", index, "dependsOn"],
          })
        }
        dependencies.add(dependency)
      }

      previousStepIds.add(step.id)
    })
  })

export const createPlan = tool({
  description:
    "Create a structured, actionable plan with ordered steps, dependencies, success criteria, and verification checks. Use this automatically when the user explicitly asks for a plan or requests substantial work with multiple dependent phases. Do not use it for simple questions or small, self-contained tasks. This tool creates a plan only; it does not execute the steps.",
  inputSchema: createPlanSchema,
  outputSchema: createPlanSchema,
  execute: async (plan) => plan,
})
