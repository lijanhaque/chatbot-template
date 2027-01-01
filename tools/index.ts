import { type InferUITools, type UIDataTypes, type UIMessage } from "ai"

import { askUser } from "./ask_user"
import { createAcademicResearchTool } from "./academic_research"
import { createCanvas } from "./canvas"
import { createChart } from "./create_chart"
import { createPlan } from "./create_plan"
import { extractDocument } from "./extract_document"
import { createGenerateFileTool } from "./generate_file"
import { createImageGenerationTool } from "./generate_image"
import { createGitHubIssuesTool } from "./github_issues"
import { createGitHubPullRequestsTool } from "./github_pull_requests"
import { createGitHubRepositoryTool } from "./github_repository"
import { githubRepo } from "./github_repo"
import { createGoogleDocsTool } from "./google_docs"
import { createGoogleSheetsTool } from "./google_sheets"
import { presentReport } from "./present_report"
import {
  createReactCanvasTool,
  type CreateReactCanvasTool,
} from "./react-canvas"
import { createResearchTool } from "./research"
import { createStockChartTool, isStockChartConfigured } from "./stock_chart"
import { getSupermemoryTools } from "./supermemory"
import { getWebSearch, isWebSearchConfigured } from "./web_search"
import { getCodeExecutionTool } from "@/lib/ai/code-execution"
import type { ImageGenerationOptions } from "@/lib/ai/models"
import { getParallelTools, isParallelConfigured } from "@/lib/ai/parallel"

const baseTools = {
  github_repo: githubRepo,
  ask_user: askUser,
}

type ChatTools = typeof baseTools & {
  github_issues: ReturnType<typeof createGitHubIssuesTool>
  github_pull_requests: ReturnType<typeof createGitHubPullRequestsTool>
  github_repository: ReturnType<typeof createGitHubRepositoryTool>
  google_docs: ReturnType<typeof createGoogleDocsTool>
  google_sheets: ReturnType<typeof createGoogleSheetsTool>
  research: ReturnType<typeof createResearchTool>
  searchMemories: ReturnType<typeof getSupermemoryTools>["searchMemories"]
  addMemory: ReturnType<typeof getSupermemoryTools>["addMemory"]
  extract_document: typeof extractDocument
  generate_file: ReturnType<typeof createGenerateFileTool>
  generate_image: ReturnType<typeof createImageGenerationTool>
  create_canvas: typeof createCanvas
  create_react_canvas: CreateReactCanvasTool
  present_report: typeof presentReport
  create_chart: typeof createChart
  create_plan: typeof createPlan
  stock_chart?: ReturnType<typeof createStockChartTool>
  academic_research?: ReturnType<typeof createAcademicResearchTool>
} & {
  web_search?: ReturnType<typeof getWebSearch>
  parallel_search?: ReturnType<typeof getParallelTools>["parallel_search"]
  parallel_extract?: ReturnType<typeof getParallelTools>["parallel_extract"]
  executeCode: ReturnType<typeof getCodeExecutionTool>
}

export {
  githubPluginIds,
  googlePluginIds,
  googleMcpPluginIds,
  notionPluginIds,
  slackPluginIds,
  figmaPluginIds,
  pluginIds,
} from "./client"
export type { PluginId } from "./client"

export function getTools(
  modelId: string,
  userId: string,
  options?: {
    codeExecutionEnabled?: boolean
    onAgentUsage?: (tokens: number) => void
    memoryNamespace?: string
    conversationId?: string
    imageGeneration?: ImageGenerationOptions
  }
): ChatTools {
  const parallelTools = isParallelConfigured() ? getParallelTools() : {}
  return {
    ...baseTools,
    github_issues: createGitHubIssuesTool(userId),
    github_pull_requests: createGitHubPullRequestsTool(userId),
    github_repository: createGitHubRepositoryTool(userId),
    google_docs: createGoogleDocsTool(userId),
    google_sheets: createGoogleSheetsTool(userId),
    research: createResearchTool({
      userId,
      memoryNamespace: options?.memoryNamespace,
      codeExecutionEnabled: options?.codeExecutionEnabled,
      onUsage: options?.onAgentUsage,
    }),
    ...getSupermemoryTools(options?.memoryNamespace ?? userId),
    extract_document: extractDocument,
    generate_file: createGenerateFileTool(userId),
    generate_image: createImageGenerationTool({
      userId,
      conversationId: options?.conversationId ?? "pending",
      options: options?.imageGeneration ?? {
        aspectRatio: "1:1",
        imageSize: "1K",
      },
    }),
    create_canvas: createCanvas,
    // Fresh instance per request so its one-call guard resets each turn.
    create_react_canvas: createReactCanvasTool(),
    present_report: presentReport,
    create_chart: createChart,
    create_plan: createPlan,
    ...(isStockChartConfigured()
      ? { stock_chart: createStockChartTool() }
      : {}),
    ...(isParallelConfigured()
      ? { academic_research: createAcademicResearchTool() }
      : {}),
    ...parallelTools,
    ...(isWebSearchConfigured() ? { web_search: getWebSearch() } : {}),
    executeCode: getCodeExecutionTool(),
  }
}

export type ChatUIMessage = UIMessage<
  {
    // Milliseconds per reasoning part, keyed by its index in the message.
    reasoningDurations?: Record<number, number>
  },
  UIDataTypes,
  InferUITools<ChatTools>
>

export type ChatMessagePart = ChatUIMessage["parts"][number]

export type TextMessagePart = Extract<ChatMessagePart, { type: "text" }>

export type ReasoningMessagePart = Extract<
  ChatMessagePart,
  { type: "reasoning" }
>

export type SourceUrlPart = Extract<ChatMessagePart, { type: "source-url" }>

export type GithubRepoToolPart = Extract<
  ChatMessagePart,
  { type: "tool-github_repo" }
>

export type AskUserToolPart = Extract<
  ChatMessagePart,
  { type: "tool-ask_user" }
>

export type WebSearchToolPart = Extract<
  ChatMessagePart,
  { type: "tool-web_search" }
>

export type ParallelWebToolPart = Extract<
  ChatMessagePart,
  { type: "tool-parallel_search" | "tool-parallel_extract" }
>

export type CodeExecutionToolPart = Extract<
  ChatMessagePart,
  { type: "tool-executeCode" }
>

export type GitHubPluginToolPart = Extract<
  ChatMessagePart,
  {
    type:
      | "tool-github_issues"
      | "tool-github_pull_requests"
      | "tool-github_repository"
  }
>

export type GooglePluginToolPart = Extract<
  ChatMessagePart,
  { type: "tool-google_docs" | "tool-google_sheets" }
>

export type NotionPluginToolPart = Extract<
  ChatMessagePart,
  { type: "dynamic-tool" }
>

export type SlackPluginToolPart = Extract<
  ChatMessagePart,
  { type: "dynamic-tool" }
>

export type FigmaPluginToolPart = Extract<
  ChatMessagePart,
  { type: "dynamic-tool" }
>

export type GoogleMcpPluginToolPart = Extract<
  ChatMessagePart,
  { type: "dynamic-tool" }
>

export type ResearchToolPart = Extract<
  ChatMessagePart,
  { type: "tool-research" }
>

export type MemoryToolPart = Extract<
  ChatMessagePart,
  {
    type: "tool-searchMemories" | "tool-addMemory"
  }
>

export type ExtractDocumentToolPart = Extract<
  ChatMessagePart,
  { type: "tool-extract_document" }
>

export type GenerateFileToolPart = Extract<
  ChatMessagePart,
  { type: "tool-generate_file" }
>

export type CanvasToolPart = Extract<
  ChatMessagePart,
  { type: "tool-create_canvas" }
>

export type ReactCanvasToolPart = Extract<
  ChatMessagePart,
  { type: "tool-create_react_canvas" }
>

export type PresentReportToolPart = Extract<
  ChatMessagePart,
  { type: "tool-present_report" }
>

export type PlanToolPart = Extract<ChatMessagePart, { type: "tool-create_plan" }>

export type ChartToolPart = Extract<
  ChatMessagePart,
  { type: "tool-create_chart" }
>

export type StockChartToolPart = Extract<
  ChatMessagePart,
  { type: "tool-stock_chart" }
>

export type AcademicResearchToolPart = Extract<
  ChatMessagePart,
  { type: "tool-academic_research" }
>
