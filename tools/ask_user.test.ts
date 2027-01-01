import { describe, expect, it } from "vitest"

import { askUserInputSchema } from "./ask_user"

describe("askUserInputSchema", () => {
  it("accepts a few variations in model-generated choice counts", () => {
    for (const choices of [
      ["A", "B"],
      ["A", "B", "C"],
      ["A", "B", "C", "D", "E"],
    ]) {
      expect(
        askUserInputSchema.safeParse({
          questions: [{ question: "Which option?", choices }],
        }).success
      ).toBe(true)
    }
  })

  it("rejects empty questions or choice lists that cannot guide an answer", () => {
    expect(
      askUserInputSchema.safeParse({
        questions: [{ question: "", choices: ["A", "B", "C"] }],
      }).success
    ).toBe(false)
    expect(
      askUserInputSchema.safeParse({
        questions: [{ question: "Which option?", choices: ["A"] }],
      }).success
    ).toBe(false)
  })
})
