import { describe, expect, it } from "vitest"

import {
  DEFAULT_MODEL,
  MODELS,
  getModelCallParameters,
  isModelAllowedForPlan,
} from "./models"

describe("model catalog", () => {
  it("provides a free model as the default and marks paid routes", () => {
    expect(MODELS.find((model) => model.id === DEFAULT_MODEL)?.billing).toBe(
      "free"
    )
    expect(isModelAllowedForPlan("openrouter-free", "free")).toBe(true)
    expect(isModelAllowedForPlan("google-gemini-3.5-flash", "free")).toBe(
      false
    )
  })

  it("allows paid models on Pro and Max plans", () => {
    expect(isModelAllowedForPlan("google-gemini-3.5-flash", "pro")).toBe(true)
    expect(isModelAllowedForPlan("google-gemini-3.5-flash", "max")).toBe(true)
  })

  it("does not allow model IDs absent from the catalog", () => {
    expect(isModelAllowedForPlan("unknown-model", "max")).toBe(false)
  })

  it("only returns generation parameters supported by AI SDK call options", () => {
    expect(
      getModelCallParameters({
        temperature: 0.3,
        topP: 0.8,
        topK: 30,
        minP: 0.2,
        frequencyPenalty: 0.1,
        presencePenalty: 0.2,
      })
    ).toEqual({
      temperature: 0.3,
      topP: 0.8,
      topK: 30,
      frequencyPenalty: 0.1,
      presencePenalty: 0.2,
    })
  })
})
