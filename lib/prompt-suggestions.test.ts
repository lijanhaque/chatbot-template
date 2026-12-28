import { describe, expect, it } from "vitest"

import { getProjectSourcePromptSuggestions } from "./prompt-suggestions"

describe("getProjectSourcePromptSuggestions", () => {
  it("creates bounded source-based prompts without model-generated text", () => {
    const suggestions = getProjectSourcePromptSuggestions(true)

    expect(suggestions).toHaveLength(4)
    expect(suggestions[0]?.prompt).toContain("project sources")
    expect(
      suggestions.every(
        ({ label, prompt }) => label.length <= 40 && prompt.length <= 240
      )
    ).toBe(true)
  })

  it("suggests adding a source when the project has none", () => {
    const suggestions = getProjectSourcePromptSuggestions(false)

    expect(suggestions).toHaveLength(4)
    expect(suggestions[0]?.prompt).toContain("add one")
  })
})
