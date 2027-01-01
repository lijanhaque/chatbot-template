import { headers } from "next/headers"
import { notFound, redirect } from "next/navigation"

import { ProjectWorkspace } from "@/components/project-workspace"
import { ensureAccountRecords, getAccountUsage } from "@/lib/billing/account"
import { listProjectConversations } from "@/lib/chat/chat-store"
import { isCodeExecutionConfigured } from "@/lib/ai/code-execution"
import { getFreshPromptSuggestions } from "@/lib/prompts/prompt-suggestions"
import { getProject, listProjectSources } from "@/lib/projects/projects"
import { getSession } from "@/lib/auth/session"
import { isAgentModeConfigured } from "@/lib/ai/vertex"
import { isParallelConfigured } from "@/lib/ai/parallel"
import { MODELS } from "@/lib/ai/models"
import { isStockChartConfigured } from "@/tools/stock_chart"

export default async function Page({
  params,
}: {
  params: Promise<{ projectId: string }>
}) {
  const session = await getSession(await headers())
  if (!session) redirect("/login")

  const { projectId } = await params
  const project = await getProject(session.user.id, projectId)
  if (!project) notFound()

  await ensureAccountRecords(session.user.id)
  const [sources, conversations, usage] = await Promise.all([
    listProjectSources(session.user.id, projectId),
    listProjectConversations(session.user.id, projectId),
    getAccountUsage(session.user.id),
  ])

  return (
    <ProjectWorkspace
      initialProject={project}
      initialSources={sources.map((source) => ({
        ...source,
        createdAt: source.createdAt.toISOString(),
      }))}
      initialConversations={conversations}
      initialUsage={usage}
      models={MODELS}
      user={{
        id: session.user.id,
        name: session.user.name,
        email: session.user.email,
        image: session.user.image ?? null,
      }}
      initialSuggestions={getFreshPromptSuggestions()}
      parallelSearchConfigured={isParallelConfigured()}
      stockChartConfigured={isStockChartConfigured()}
      codeExecutionConfigured={isCodeExecutionConfigured()}
      agentModeConfigured={isAgentModeConfigured()}
    />
  )
}