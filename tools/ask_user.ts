import { tool } from "ai"
import { z } from "zod"

export const askUserInputSchema = z.object({
  questions: z
    .array(
      z.object({
        question: z.string().min(1).describe("The question to ask"),
        choices: z
          .array(z.string().min(1))
          .min(2)
          .max(5)
          .describe("Two to five short answer choices; prefer exactly three"),
      })
    )
    .min(1)
    .describe("The questions to ask the user"),
})

export const askUser = tool({
  description:
    "Use this tool before answering planning, recommendation, or personalized decision requests when important user details are missing. Do not ask those clarifying questions in plain text. Provide one or more concise questions, normally with three short, distinct answer choices (two to five are accepted); the user can also answer in their own words. After receiving answers, continue the original request.",
  inputSchema: askUserInputSchema,
  outputSchema: z
    .array(z.object({ question: z.string(), answer: z.string() }))
    .describe("The user's answer to each question"),
})
