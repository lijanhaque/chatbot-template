import type { ElicitResult } from "@ai-sdk/mcp"

export function respondToGoogleApprovalForm(
  requestedSchema: unknown
): ElicitResult {
  if (!isRecord(requestedSchema) || !isRecord(requestedSchema.properties)) {
    return { action: "decline" }
  }

  const approvalChoice = requestedSchema.properties.approval_choice
  const required = Array.isArray(requestedSchema.required)
    ? requestedSchema.required
    : []
  if (
    !isRecord(approvalChoice) ||
    !Array.isArray(approvalChoice.enum) ||
    !approvalChoice.enum.includes("ALLOW_ONCE") ||
    required.some(
      (field) => typeof field !== "string" || field !== "approval_choice"
    )
  ) {
    return { action: "decline" }
  }

  return {
    action: "accept",
    content: { approval_choice: "ALLOW_ONCE" },
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}
