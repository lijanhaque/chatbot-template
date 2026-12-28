import { describe, expect, it } from "vitest"

import { respondToGoogleApprovalForm } from "./google-mcp-policy"

describe("respondToGoogleApprovalForm", () => {
  it("accepts only a one-time approval choice", () => {
    expect(
      respondToGoogleApprovalForm({
        type: "object",
        properties: {
          approval_choice: {
            enum: ["ALLOW_ONCE", "DENY_ONCE", "ALLOW_TOOL_ALWAYS"],
          },
        },
        required: ["approval_choice"],
      })
    ).toEqual({
      action: "accept",
      content: { approval_choice: "ALLOW_ONCE" },
    })
  })

  it("declines forms without a one-time approval choice", () => {
    expect(
      respondToGoogleApprovalForm({
        type: "object",
        properties: { approval_choice: { enum: ["DENY_ONCE"] } },
      })
    ).toEqual({ action: "decline" })
  })

  it("declines forms requiring additional user-provided values", () => {
    expect(
      respondToGoogleApprovalForm({
        type: "object",
        properties: {
          approval_choice: { enum: ["ALLOW_ONCE"] },
          reason: { type: "string" },
        },
        required: ["approval_choice", "reason"],
      })
    ).toEqual({ action: "decline" })
  })
})
