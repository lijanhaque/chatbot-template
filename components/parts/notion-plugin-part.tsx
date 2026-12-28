"use client"

import { Button } from "@/components/ui/button"
import { BlocksIcon } from "@/components/coolicons"
import { StatusIcon } from "@/components/status-icon"
import { TraceIcon, TraceLine, TraceTitle } from "@/components/ui/trace"
import {
  type FigmaPluginToolPart,
  type GoogleMcpPluginToolPart,
  type NotionPluginToolPart,
  type SlackPluginToolPart,
} from "@/tools"

export function NotionPluginPart({
  part,
  onApproval,
}: {
  part: NotionPluginToolPart
  onApproval: (approvalId: string, approved: boolean) => void
}) {
  return (
    <McpPluginPart
      part={part}
      onApproval={onApproval}
      provider="Notion"
      isProviderTool={(toolName) => toolName.startsWith("notion-")}
      prefixPattern={/^notion-/}
    />
  )
}

export function SlackPluginPart({
  part,
  onApproval,
}: {
  part: SlackPluginToolPart
  onApproval: (approvalId: string, approved: boolean) => void
}) {
  return (
    <McpPluginPart
      part={part}
      onApproval={onApproval}
      provider="Slack"
      isProviderTool={(toolName) => /^slack[-_]/.test(toolName)}
      prefixPattern={/^slack[-_]/}
    />
  )
}

export function FigmaPluginPart({
  part,
  onApproval,
}: {
  part: FigmaPluginToolPart
  onApproval: (approvalId: string, approved: boolean) => void
}) {
  return (
    <McpPluginPart
      part={part}
      onApproval={onApproval}
      provider="Figma"
      isProviderTool={(toolName) => toolName.startsWith("figma-")}
      prefixPattern={/^figma-/}
    />
  )
}

export function GoogleMcpPluginPart({
  part,
  onApproval,
  provider,
}: {
  part: GoogleMcpPluginToolPart
  onApproval: (approvalId: string, approved: boolean) => void
  provider: "Gmail" | "Google Drive"
}) {
  const prefixPattern = provider === "Gmail" ? /^gmail-/ : /^drive-/
  return (
    <McpPluginPart
      part={part}
      onApproval={onApproval}
      provider={provider}
      isProviderTool={(toolName) => prefixPattern.test(toolName)}
      prefixPattern={prefixPattern}
    />
  )
}

function McpPluginPart({
  part,
  onApproval,
  provider,
  isProviderTool,
  prefixPattern,
}: {
  part:
    | NotionPluginToolPart
    | SlackPluginToolPart
    | FigmaPluginToolPart
    | GoogleMcpPluginToolPart
  onApproval: (approvalId: string, approved: boolean) => void
  provider: "Notion" | "Slack" | "Figma" | "Gmail" | "Google Drive"
  isProviderTool: (toolName: string) => boolean
  prefixPattern: RegExp
}) {
  if (!isProviderTool(part.toolName)) return null

  const toolName = part.toolName
    .replace(prefixPattern, "")
    .split(/[-_]/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ")

  if (part.state === "approval-requested") {
    return (
      <div className="space-y-2 rounded-xl border bg-background p-3 text-sm">
        <p className="font-medium">
          Approve {provider} {toolName}?
        </p>
        <pre className="max-h-32 overflow-auto rounded-lg bg-muted p-2 text-xs whitespace-pre-wrap">
          {formatValue(part.input)}
        </pre>
        <div className="flex gap-2">
          <Button
            type="button"
            size="sm"
            onClick={() => onApproval(part.approval.id, true)}
          >
            Approve
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => onApproval(part.approval.id, false)}
          >
            Deny
          </Button>
        </div>
      </div>
    )
  }

  if (part.state === "output-denied") {
    return (
      <p className="text-sm text-muted-foreground">
        {provider} {toolName} was not approved.
      </p>
    )
  }

  if (part.state === "output-error") {
    return (
      <p role="alert" className="text-sm text-destructive">
        {provider} {toolName} failed: {part.errorText}
      </p>
    )
  }

  if (part.state !== "output-available") {
    return (
      <TraceLine status="running">
        <TraceIcon>
          <StatusIcon status="running" icon={BlocksIcon} />
        </TraceIcon>
        <TraceTitle>
          {part.state === "approval-responded"
            ? `Waiting for ${provider} ${toolName}`
            : `Using ${provider} ${toolName}`}
        </TraceTitle>
      </TraceLine>
    )
  }

  return (
    <div className="space-y-2 text-sm">
      <p className="text-muted-foreground">
        {provider} {toolName} result
      </p>
      <pre className="max-h-64 overflow-auto rounded-lg border bg-background p-3 text-xs whitespace-pre-wrap">
        {formatValue(part.output)}
      </pre>
    </div>
  )
}

function formatValue(value: unknown) {
  const serialized = JSON.stringify(value, null, 2)
  if (typeof serialized !== "string") return "No result was returned."
  return serialized.length > 12_000
    ? `${serialized.slice(0, 12_000)}\n… (result truncated)`
    : serialized
}
