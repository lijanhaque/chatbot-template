import type { Metadata } from "next"
import { headers } from "next/headers"

import { MODELS } from "@/lib/ai/models"
import { Chat } from "@/components/chat"
import { ensureAccountRecords, getAccountUsage } from "@/lib/billing/account"
import { listConversations } from "@/lib/chat/chat-store"
import { getFreshPromptSuggestions } from "@/lib/prompts/prompt-suggestions"
import { isParallelConfigured } from "@/lib/ai/parallel"
import { isWebSearchConfigured } from "@/tools/web_search"
import { isCodeExecutionConfigured } from "@/lib/ai/code-execution"
import { isAgentModeConfigured } from "@/lib/ai/vertex"
import { getSession } from "@/lib/auth/session"
import { isStockChartConfigured } from "@/tools/stock_chart"

export const metadata: Metadata = {
  title: "Vertix",
  description: "Chat with AI using Vertix.",
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const session = await getSession(await headers())
  const suggestions = getFreshPromptSuggestions()
  const parallelSearchConfigured = isParallelConfigured()
  const stockChartConfigured = isStockChartConfigured()
  const webSearchConfigured = isWebSearchConfigured()
  const codeExecutionConfigured = isCodeExecutionConfigured()
  const agentModeConfigured = isAgentModeConfigured()
  const query = await searchParams
  const githubConnectionResult =
    query.integration === "github"
      ? typeof query.integrationError === "string"
        ? query.integrationError
        : "connected"
      : null
  const googleConnectionResult =
    query.integration === "google"
      ? typeof query.integrationError === "string"
        ? query.integrationError
        : "connected"
      : null
  const googleMcpConnectionResult =
    query.integration === "google-mcp"
      ? typeof query.integrationError === "string"
        ? query.integrationError
        : "connected"
      : null
  const notionConnectionResult =
    query.integration === "notion"
      ? typeof query.integrationError === "string"
        ? query.integrationError
        : "connected"
      : null
  const slackConnectionResult =
    query.integration === "slack"
      ? typeof query.integrationError === "string"
        ? query.integrationError
        : "connected"
      : null
  const figmaConnectionResult =
    query.integration === "figma"
      ? typeof query.integrationError === "string"
        ? query.integrationError
        : "connected"
      : null
  if (!session) {
    return (
      <Chat
        models={MODELS}
        user={null}
        initialSuggestions={suggestions}
        githubConnectionResult={githubConnectionResult}
        googleConnectionResult={googleConnectionResult}
        googleMcpConnectionResult={googleMcpConnectionResult}
        notionConnectionResult={notionConnectionResult}
        slackConnectionResult={slackConnectionResult}
        figmaConnectionResult={figmaConnectionResult}
        parallelSearchConfigured={parallelSearchConfigured}
        stockChartConfigured={stockChartConfigured}
        webSearchConfigured={webSearchConfigured}
        codeExecutionConfigured={codeExecutionConfigured}
        agentModeConfigured={agentModeConfigured}
      />
    )
  }

  await ensureAccountRecords(session.user.id)
  const [conversations, usage] = await Promise.all([
    listConversations(session.user.id),
    getAccountUsage(session.user.id),
  ])

  return (
    <Chat
      models={MODELS}
      initialSuggestions={suggestions}
      githubConnectionResult={githubConnectionResult}
      googleConnectionResult={googleConnectionResult}
      googleMcpConnectionResult={googleMcpConnectionResult}
      notionConnectionResult={notionConnectionResult}
      slackConnectionResult={slackConnectionResult}
      figmaConnectionResult={figmaConnectionResult}
      parallelSearchConfigured={parallelSearchConfigured}
      stockChartConfigured={stockChartConfigured}
      webSearchConfigured={webSearchConfigured}
      codeExecutionConfigured={codeExecutionConfigured}
      agentModeConfigured={agentModeConfigured}
      user={{
        id: session.user.id,
        name: session.user.name,
        email: session.user.email,
        image: session.user.image ?? null,
      }}
      initialConversations={conversations}
      initialUsage={usage}
    />
  )
}
