"use client"

import * as React from "react"
import { useChat } from "@ai-sdk/react"
import {
  lastAssistantMessageIsCompleteWithApprovalResponses,
  lastAssistantMessageIsCompleteWithToolCalls,
} from "ai"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  Check,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  FilePlus2Icon,
  FileTextIcon,
  FolderKanban,
  LogOut,
  MessageSquare,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Puzzle,
  Settings,
  Sparkles,
  Search,
  Trash,
  X,
} from "@/components/coolicons"
import { GridFullWaveLoader } from "@/components/ui/grid-full-wave-loader"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

import { deleteBulkUserChats, deleteUserChat } from "@/app/action"
import {
  type ImageGenerationOptions,
  resolveChatModelId,
  type GatewayModel,
} from "@/lib/ai/models"
import {
  getProjectSourcePromptSuggestions,
  type PromptSuggestion,
} from "@/lib/prompts/prompt-suggestions"
import { type ChatUIMessage, type PluginId } from "@/tools"
import { cn } from "@/lib/shared/utils"
import { authClient } from "@/lib/auth/auth-client"
import { ChatMessage } from "@/components/chat-message"
import { PromptForm } from "@/components/prompt-form"
import { QuestionCard } from "@/components/question-card"
import { Suggestions } from "@/components/suggestions"
import { ThemeSelect } from "@/components/theme-select"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import { Message, MessageContent } from "@/components/ui/message"
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@/components/ui/message-scroller"
import { Trace, TraceIcon, TraceLine, TraceTitle } from "@/components/ui/trace"
import type { FileUIPart } from "ai"
import type { ConversationSummary } from "@/lib/chat/chat-store"

const subscribeToHydration = () => () => {}
const getHydratedSnapshot = () => true
const getServerHydrationSnapshot = () => false
const DESKTOP_SIDEBAR_MEDIA_QUERY = "(min-width: 768px)"
const subscribeToDesktopSidebar = (callback: () => void) => {
  const mediaQuery = window.matchMedia(DESKTOP_SIDEBAR_MEDIA_QUERY)
  mediaQuery.addEventListener("change", callback)
  return () => mediaQuery.removeEventListener("change", callback)
}
const getDesktopSidebarSnapshot = () =>
  window.matchMedia(DESKTOP_SIDEBAR_MEDIA_QUERY).matches
const getServerDesktopSidebarSnapshot = () => false

function VertixGlyph() {
  return (
    <svg viewBox="0 0 32 32" className="size-5" fill="none" aria-hidden="true">
      <path
        d="M6.5 7.5h5.2L16 20.8l4.3-13.3h5.2L16 27 6.5 7.5Z"
        fill="currentColor"
      />
      <circle cx="25.5" cy="7" r="2" fill="currentColor" />
      <circle cx="7" cy="24.5" r="1.5" fill="currentColor" opacity=".65" />
    </svg>
  )
}

function getTimeBasedGreeting(name?: string | null) {
  const hour = new Date().getHours()
  const greeting =
    hour >= 5 && hour < 12
      ? "Good morning"
      : hour >= 12 && hour < 17
        ? "Good afternoon"
        : hour >= 17 && hour < 22
          ? "Good evening"
          : "Up late"
  const firstName = name?.trim().split(/\s+/)[0]
  return firstName ? `${greeting}, ${firstName}` : greeting
}

type ChatUser = {
  id: string
  name: string
  email: string
  image: string | null
}

type ChatUsage = {
  plan: "free" | "pro" | "max"
  planName: string
  canManageBilling: boolean
  tokensUsed: number
  dailyTokenLimit: number
  conversationsStartedToday: number
  dailyConversationLimit: number
}

type ProjectSource = {
  id: string
  name: string
  contentType: string
  status: string
  createdAt: string
}

type ProjectTab = "chats" | "sources"

const EMPTY_CONVERSATIONS: ConversationSummary[] = []
const EMPTY_PLUGIN_IDS: PluginId[] = []
const DEFAULT_IMAGE_GENERATION_OPTIONS: ImageGenerationOptions = {
  aspectRatio: "1:1",
  imageSize: "1K",
}

function getImageGenerationRequestOptions(options: ImageGenerationOptions) {
  return { imageGeneration: options }
}

function ConversationHistoryItem({
  conversation,
  isActive,
  isDisabled,
  isSelected,
  isSelecting,
  onOpen,
  onDelete,
  onToggleSelection,
}: {
  conversation: ConversationSummary
  isActive: boolean
  isDisabled: boolean
  isSelected: boolean
  isSelecting: boolean
  onOpen: () => void
  onDelete: () => void
  onToggleSelection: () => void
}) {
  const [menuOpen, setMenuOpen] = React.useState(false)
  const holdTimer = React.useRef<number | null>(null)
  const suppressClick = React.useRef(false)

  function clearHoldTimer() {
    if (holdTimer.current !== null) {
      window.clearTimeout(holdTimer.current)
      holdTimer.current = null
    }
  }

  function startHold(event: React.PointerEvent<HTMLButtonElement>) {
    if (isDisabled || (event.pointerType === "mouse" && event.button !== 0)) {
      return
    }

    clearHoldTimer()
    holdTimer.current = window.setTimeout(() => {
      suppressClick.current = true
      setMenuOpen(true)
    }, 550)
  }

  React.useEffect(
    () => () => {
      if (holdTimer.current !== null) {
        window.clearTimeout(holdTimer.current)
      }
    },
    []
  )

  return (
    <div className="group flex items-center gap-1">
      <button
        type="button"
        disabled={isDisabled}
        onPointerDown={startHold}
        onPointerUp={clearHoldTimer}
        onPointerCancel={clearHoldTimer}
        onPointerLeave={clearHoldTimer}
        onContextMenu={(event) => {
          event.preventDefault()
          const wasHolding = holdTimer.current !== null
          clearHoldTimer()
          if (wasHolding) suppressClick.current = true
          setMenuOpen(true)
        }}
        onClick={() => {
          if (suppressClick.current) {
            suppressClick.current = false
            return
          }
          if (isSelecting) {
            onToggleSelection()
          } else {
            onOpen()
          }
        }}
        aria-current={isActive ? "page" : undefined}
        aria-pressed={isSelecting ? isSelected : undefined}
        className={cn(
          "flex min-w-0 flex-1 touch-manipulation items-center gap-2.5 rounded-lg px-2 py-2 text-left text-sm transition-colors select-none hover:bg-muted disabled:opacity-50",
          isActive && "bg-muted font-medium text-foreground",
          isSelected && "bg-muted"
        )}
      >
        {isSelecting ? (
          <span
            className={cn(
              "flex size-4 shrink-0 items-center justify-center rounded border",
              isSelected
                ? "border-primary bg-primary text-primary-foreground"
                : "border-muted-foreground/50"
            )}
            aria-hidden="true"
          >
            {isSelected && <Check className="size-3" />}
          </span>
        ) : (
          <MessageSquare
            className="size-4 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
        )}
        <span className="truncate">{conversation.title}</span>
      </button>

      <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
        <DropdownMenuTrigger
          render={
            <button
              type="button"
              disabled={isDisabled}
              aria-label={`Options for ${conversation.title}`}
              className="flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground opacity-100 transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:opacity-0 md:group-focus-within:opacity-100 md:group-hover:opacity-100"
            >
              <MoreHorizontal className="size-4" aria-hidden="true" />
            </button>
          }
        />
        <DropdownMenuContent side="right" align="start" className="w-44">
          <DropdownMenuItem onClick={onToggleSelection}>
            {isSelecting ? "Toggle selection" : "Select chat"}
          </DropdownMenuItem>
          <DropdownMenuItem
            disabled={isDisabled}
            onClick={onDelete}
            variant="destructive"
          >
            <Trash aria-hidden="true" />
            Delete chat
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

function ProjectSourcesPanel({
  sources,
  isUploading,
  projectError,
  notice,
  removingSourceId,
  removeSource,
  chooseSourceFile,
}: {
  sources: ProjectSource[]
  isUploading: boolean
  projectError?: string
  notice?: string
  removingSourceId?: string | null
  removeSource?: (sourceId: string) => void
  chooseSourceFile?: () => void
}) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
        <div className="max-w-2xl">
          <h1 className="text-2xl font-semibold tracking-tight">
            Project sources
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Add files to give chats in this project searchable context.
          </p>
        </div>

        <section
          aria-label="Add a source"
          aria-busy={isUploading}
          className="mt-7 flex flex-col gap-4 rounded-xl border border-dashed bg-muted/20 px-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-6"
        >
          <div className="flex min-w-0 items-start gap-3">
            <FilePlus2Icon
              className="mt-0.5 size-5 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
            <div>
              <h2 className="text-sm font-medium">Add a file</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                TXT, Markdown, CSV, JSON, PDF, DOCX, XLSX, or PPTX. Up to 25 MB.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={chooseSourceFile}
            disabled={isUploading || !chooseSourceFile}
            className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FilePlus2Icon className="size-4" aria-hidden="true" />
            {isUploading ? "Uploading…" : "Choose file"}
          </button>
        </section>

        {(projectError || notice) && (
          <p
            role={projectError ? "alert" : "status"}
            className={`mt-4 text-sm ${projectError ? "text-destructive" : "text-muted-foreground"}`}
          >
            {projectError || notice}
          </p>
        )}

        <section className="mt-8" aria-labelledby="project-sources-heading">
          <div className="flex items-baseline justify-between gap-3">
            <h2
              id="project-sources-heading"
              className="text-base font-semibold"
            >
              Your sources
            </h2>
            <span className="text-sm text-muted-foreground">
              {sources.length}
            </span>
          </div>

          {sources.length === 0 ? (
            <p className="mt-3 border-y py-8 text-sm text-muted-foreground">
              No sources yet. Choose a file above to add context to this
              project.
            </p>
          ) : (
            <ul className="mt-3 divide-y border-y">
              {sources.map((source) => (
                <li
                  key={source.id}
                  className="flex min-w-0 items-center gap-3 py-3"
                >
                  <FileTextIcon
                    className="size-5 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">
                      {source.name}
                    </span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      {source.status === "ready" ? "Ready" : source.status}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => removeSource?.(source.id)}
                    disabled={removingSourceId === source.id || !removeSource}
                    aria-label={`Remove ${source.name}`}
                    className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Trash className="size-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}

export function Chat({
  models,
  user,
  projectId,
  projectName,
  projectPluginIds = [],
  initialSuggestions,
  initialConversations = EMPTY_CONVERSATIONS,
  initialUsage = null,
  githubConnectionResult,
  googleConnectionResult,
  googleMcpConnectionResult,
  notionConnectionResult,
  slackConnectionResult,
  figmaConnectionResult,
  parallelSearchConfigured = false,
  stockChartConfigured = false,
  webSearchConfigured = false,
  codeExecutionConfigured = false,
  agentModeConfigured = false,
  activeTab,
  onTabChange,
  onProjectSettingsOpen,
  sources,
  isUploading,
  projectError,
  notice,
  removingSourceId,
  removeSource,
  chooseSourceFile,
}: {
  models: GatewayModel[]
  user: ChatUser | null
  projectId?: string
  projectName?: string
  projectPluginIds?: PluginId[]
  initialSuggestions: PromptSuggestion[]
  initialConversations?: ConversationSummary[]
  initialUsage?: ChatUsage | null
  githubConnectionResult?: string | null
  googleConnectionResult?: string | null
  googleMcpConnectionResult?: string | null
  notionConnectionResult?: string | null
  slackConnectionResult?: string | null
  figmaConnectionResult?: string | null
  parallelSearchConfigured?: boolean
  stockChartConfigured?: boolean
  webSearchConfigured?: boolean
  codeExecutionConfigured?: boolean
  agentModeConfigured?: boolean
  activeTab?: ProjectTab
  onTabChange?: (tab: ProjectTab) => void
  onProjectSettingsOpen?: () => void
  sources?: ProjectSource[]
  isUploading?: boolean
  projectError?: string
  notice?: string
  removingSourceId?: string | null
  removeSource?: (sourceId: string) => void
  chooseSourceFile?: () => void
}) {
  const router = useRouter()
  const hasPaidFeatures =
    initialUsage?.plan !== undefined && initialUsage.plan !== "free"
  const [model, setModel] = React.useState(models[0]?.id ?? "")
  const isDesktop = React.useSyncExternalStore(
    subscribeToDesktopSidebar,
    getDesktopSidebarSnapshot,
    getServerDesktopSidebarSnapshot
  )
  const [sidebarPreference, setSidebarPreference] = React.useState<
    boolean | null
  >(null)
  const sidebarOpen = sidebarPreference ?? isDesktop
  const setSidebarOpen = React.useCallback(
    (nextOpen: React.SetStateAction<boolean>) => {
      setSidebarPreference((currentPreference) => {
        const currentOpen = currentPreference ?? isDesktop
        return typeof nextOpen === "function" ? nextOpen(currentOpen) : nextOpen
      })
    },
    [isDesktop]
  )
  const [isPluginDialogOpen, setIsPluginDialogOpen] = React.useState(
    Boolean(
      githubConnectionResult ||
      googleConnectionResult ||
      googleMcpConnectionResult ||
      notionConnectionResult ||
      slackConnectionResult ||
      figmaConnectionResult
    )
  )
  const hasMounted = React.useSyncExternalStore(
    subscribeToHydration,
    getHydratedSnapshot,
    getServerHydrationSnapshot
  )
  const [personalizedSuggestions, setPersonalizedSuggestions] = React.useState<{
    key: string
    suggestions: PromptSuggestion[]
  } | null>(null)
  const [suggestionRequest, setSuggestionRequest] = React.useState<{
    key: string
    status: "error"
    message: string
  } | null>(null)
  const [suggestionRefreshId, setSuggestionRefreshId] = React.useState(0)
  const [activeConversationId, setActiveConversationId] = React.useState<
    string | null
  >(null)
  const [storedPluginIds, setActivePluginIds] =
    React.useState<PluginId[]>(projectPluginIds)
  const activePluginIds = hasPaidFeatures ? storedPluginIds : EMPTY_PLUGIN_IDS
  const [parallelSearchEnabled, setParallelSearchEnabled] =
    React.useState(false)
  const [academicResearchEnabled, setAcademicResearchEnabled] =
    React.useState(false)
  const [stockChartEnabled, setStockChartEnabled] = React.useState(false)
  const [webSearchEnabled, setWebSearchEnabled] = React.useState(false)
  const [codeExecutionEnabled, setCodeExecutionEnabled] = React.useState(false)
  const [agentModePreference, setAgentModeEnabled] = React.useState(false)
  const agentModeEnabled = hasPaidFeatures && agentModePreference
  const [canvasEnabled, setCanvasEnabled] = React.useState(false)
  const [imageGenerationOptions, setImageGenerationOptions] =
    React.useState<ImageGenerationOptions>(DEFAULT_IMAGE_GENERATION_OPTIONS)
  const [hiddenConversationIds, setHiddenConversationIds] = React.useState<
    string[]
  >([])
  const hiddenConversationIdSet = new Set(hiddenConversationIds)
  const conversations = initialConversations.filter(
    (conversation) => !hiddenConversationIdSet.has(conversation.id)
  )
  const [isSelectingChats, setIsSelectingChats] = React.useState(false)
  const [isConversationSearchOpen, setIsConversationSearchOpen] =
    React.useState(false)
  const [isConversationHistoryOpen, setIsConversationHistoryOpen] =
    React.useState(false)
  const [conversationSearchQuery, setConversationSearchQuery] =
    React.useState("")
  const conversationSearchInputRef = React.useRef<HTMLInputElement>(null)
  React.useEffect(() => {
    if (isConversationSearchOpen) {
      conversationSearchInputRef.current?.focus()
    }
  }, [isConversationSearchOpen])
  const [selectedConversationIds, setSelectedConversationIds] = React.useState<
    string[]
  >([])
  const [isDeletingChats, setIsDeletingChats] = React.useState(false)
  const usage = initialUsage
  const [conversationError, setConversationError] = React.useState("")
  const [isLoadingConversation, setIsLoadingConversation] =
    React.useState(false)

  const {
    messages,
    sendMessage,
    regenerate,
    status,
    stop,
    error,
    addToolOutput,
    addToolApprovalResponse,
    setMessages,
  } = useChat<ChatUIMessage>({
    // Resume the conversation automatically once the user has answered the
    // ask_user questionnaire.
    sendAutomaticallyWhen: ({ messages }) =>
      lastAssistantMessageIsCompleteWithToolCalls({ messages }) ||
      lastAssistantMessageIsCompleteWithApprovalResponses({ messages }),
    onFinish: () => router.refresh(),
  })

  const signedInUserId = user?.id
  const suggestionRequestKey = JSON.stringify({
    userId: signedInUserId,
    projectId,
    sources:
      sources?.map((source) => `${source.id}:${source.status}`).sort() ?? [],
    agentModeEnabled,
    pluginIds: [...activePluginIds].sort(),
    parallelSearchEnabled,
    academicResearchEnabled,
    stockChartEnabled,
    webSearchEnabled,
    codeExecutionEnabled,
    canvasEnabled,
    refreshId: suggestionRefreshId,
  })
  const currentSuggestions =
    personalizedSuggestions?.key === suggestionRequestKey
      ? personalizedSuggestions.suggestions
      : null
  const currentSuggestionError =
    suggestionRequest?.key === suggestionRequestKey &&
    suggestionRequest.status === "error"
      ? suggestionRequest.message
      : ""
  const suggestionsLoading =
    Boolean(user) &&
    messages.length === 0 &&
    !currentSuggestions &&
    !currentSuggestionError
  const suggestionLoadingLabel = projectId
    ? "Preparing project suggestions"
    : "Loading personalized suggestions"
  const suggestionLoadingMessage = projectId
    ? "Preparing project suggestions…"
    : "Personalizing suggestions…"
  const suggestionFallbackMessage = projectId
    ? "Showing project suggestions instead."
    : "Showing starter suggestions instead."
  const projectSuggestions = projectId
    ? getProjectSourcePromptSuggestions(
        sources?.some((source) => source.status === "ready") ?? false
      )
    : initialSuggestions
  const visibleSuggestions = !user
    ? initialSuggestions
    : (currentSuggestions ?? (currentSuggestionError ? projectSuggestions : []))

  React.useEffect(() => {
    if (!signedInUserId || messages.length > 0) return

    const controller = new AbortController()
    void (async () => {
      try {
        const response = await fetch("/api/prompt-suggestions", {
          method: "POST",
          headers: { "content-type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            ...(projectId ? { projectId } : {}),
            agentMode: agentModeEnabled,
            pluginIds: activePluginIds,
            parallelSearchEnabled,
            academicResearchEnabled,
            stockChartEnabled,
            webSearchEnabled,
            codeExecutionEnabled,
            canvasEnabled,
          }),
        })
        const result = (await response.json()) as {
          suggestions?: PromptSuggestion[]
          error?: string
        }
        if (controller.signal.aborted) return
        if (!response.ok || !result.suggestions) {
          throw new Error(
            result.error ?? "Unable to load personalized suggestions."
          )
        }
        setPersonalizedSuggestions({
          key: suggestionRequestKey,
          suggestions: result.suggestions,
        })
        setSuggestionRequest(null)
      } catch (error) {
        if (controller.signal.aborted) return
        setSuggestionRequest({
          key: suggestionRequestKey,
          status: "error",
          message:
            error instanceof Error
              ? error.message
              : "Unable to load personalized suggestions.",
        })
      }
    })()

    return () => controller.abort()
  }, [
    activePluginIds,
    agentModeEnabled,
    canvasEnabled,
    codeExecutionEnabled,
    messages.length,
    parallelSearchEnabled,
    academicResearchEnabled,
    stockChartEnabled,
    projectId,
    suggestionRequestKey,
    signedInUserId,
    webSearchEnabled,
  ])

  function respondToToolApproval(approvalId: string, approved: boolean) {
    addToolApprovalResponse({
      id: approvalId,
      approved,
      options: {
        body: {
          model: effectiveModel,
          ...getImageGenerationRequestOptions(imageGenerationOptions),
          agentMode: agentModeEnabled,
          conversationId: activeConversationId,
          ...(projectId ? { projectId } : {}),
          pluginIds: activePluginIds,
          parallelSearchEnabled,
          academicResearchEnabled,
          stockChartEnabled,
          webSearchEnabled,
          codeExecutionEnabled,
          canvasEnabled,
        },
      },
    })
  }

  const resolvedModel = models.some((m) => m.id === model)
    ? model
    : (models[0]?.id ?? "")
  const effectiveModel = resolveChatModelId({
    modelId: resolvedModel,
    agentMode: agentModeEnabled,
    canvasEnabled,
  })

  const isBusy = status === "submitted" || status === "streaming"

  const startNewChat = () => {
    onTabChange?.("chats")
    setMessages([])
    setSuggestionRefreshId((current) => current + 1)
    setActiveConversationId(null)
    setConversationError("")
    setSidebarOpen(false)
  }

  async function sendPrompt(
    text: string,
    files: FileUIPart[] = [],
    askUserFirst = false,
    pluginIds = activePluginIds,
    useParallelSearch = parallelSearchEnabled,
    useAcademicResearch = academicResearchEnabled,
    useStockChart = stockChartEnabled,
    useWebSearch = webSearchEnabled,
    useCodeExecution = codeExecutionEnabled,
    useAgentMode = agentModeEnabled,
    useCanvas = canvasEnabled,
    imageGeneration = imageGenerationOptions
  ) {
    if (!user) {
      router.push("/login")
      return
    }

    const conversationId = activeConversationId ?? crypto.randomUUID()
    setActiveConversationId(conversationId)
    if (projectId && hasPaidFeatures) {
      const settingsResponse = await fetch(`/api/projects/${projectId}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ pluginIds }),
      })
      if (!settingsResponse.ok) {
        setConversationError("Unable to save this project's integrations.")
        return
      }
    }
    setActivePluginIds(pluginIds)
    setConversationError("")
    const requestModel = resolveChatModelId({
      modelId: resolvedModel,
      agentMode: useAgentMode,
      canvasEnabled: useCanvas,
    })
    return sendMessage(
      { text, files },
      {
        body: {
          model: requestModel,
          ...getImageGenerationRequestOptions(imageGeneration),
          agentMode: useAgentMode,
          conversationId,
          ...(projectId ? { projectId } : {}),
          pluginIds,
          parallelSearchEnabled: useParallelSearch,
          academicResearchEnabled: useAcademicResearch,
          stockChartEnabled: useStockChart,
          webSearchEnabled: useWebSearch,
          codeExecutionEnabled: useCodeExecution,
          canvasEnabled: useCanvas,
          ...(askUserFirst ? { askUserFirst: true } : {}),
        },
      }
    )
  }

  function submitTextQuestionnaire(
    answers: { question: string; answer: string }[]
  ) {
    if (!user || !activeConversationId) return

    void sendMessage(
      {
        text: answers
          .map(({ question, answer }) => `${question}\n${answer}`)
          .join("\n\n"),
      },
      {
        body: {
          model: effectiveModel,
          ...getImageGenerationRequestOptions(imageGenerationOptions),
          agentMode: agentModeEnabled,
          conversationId: activeConversationId,
          ...(projectId ? { projectId } : {}),
          pluginIds: activePluginIds,
          parallelSearchEnabled,
          academicResearchEnabled,
          stockChartEnabled,
          webSearchEnabled,
          codeExecutionEnabled,
          canvasEnabled,
        },
      }
    )
  }

  async function openConversation(conversationId: string) {
    setIsLoadingConversation(true)
    setConversationError("")

    try {
      const projectQuery = projectId
        ? `?projectId=${encodeURIComponent(projectId)}`
        : ""
      const response = await fetch(
        `/api/conversations/${encodeURIComponent(conversationId)}${projectQuery}`
      )
      const result = (await response.json()) as {
        messages?: ChatUIMessage[]
        error?: string
      }

      if (!response.ok || !result.messages) {
        throw new Error(result.error ?? "Unable to load this conversation.")
      }

      setMessages(result.messages)
      setActiveConversationId(conversationId)
      onTabChange?.("chats")
      setSidebarOpen(false)
    } catch (error) {
      setConversationError(
        error instanceof Error
          ? error.message
          : "Unable to load this conversation."
      )
    } finally {
      setIsLoadingConversation(false)
    }
  }

  function toggleConversationSelection(conversationId: string) {
    setIsSelectingChats(true)
    setSelectedConversationIds((current) =>
      current.includes(conversationId)
        ? current.filter((id) => id !== conversationId)
        : [...current, conversationId]
    )
  }

  function clearActiveConversationIfDeleted(conversationIds: string[]) {
    if (
      activeConversationId &&
      conversationIds.includes(activeConversationId)
    ) {
      setActiveConversationId(null)
      setMessages([])
      setSuggestionRefreshId((current) => current + 1)
    }
  }

  async function deleteConversationFromHistory(conversationId: string) {
    setConversationError("")
    setIsDeletingChats(true)
    try {
      const result = await deleteUserChat(conversationId, projectId)
      if (!result.deleted) {
        throw new Error("This chat was not found or was already deleted.")
      }

      setHiddenConversationIds((current) =>
        current.includes(conversationId)
          ? current
          : [...current, conversationId]
      )
      setSelectedConversationIds((current) =>
        current.filter((id) => id !== conversationId)
      )
      clearActiveConversationIfDeleted([conversationId])
    } catch (error) {
      setConversationError(
        error instanceof Error ? error.message : "Unable to delete this chat."
      )
    } finally {
      setIsDeletingChats(false)
    }
  }

  async function deleteSelectedConversations() {
    if (selectedConversationIds.length === 0) return

    setConversationError("")
    setIsDeletingChats(true)
    try {
      const idsToDelete = selectedConversationIds
      const result = await deleteBulkUserChats(idsToDelete, projectId)
      if (result.deletedIds.length === 0) {
        throw new Error("None of the selected chats could be deleted.")
      }

      const deletedIds = new Set(result.deletedIds)
      setHiddenConversationIds((current) => [
        ...new Set([...current, ...result.deletedIds]),
      ])
      setSelectedConversationIds((current) =>
        current.filter((id) => !deletedIds.has(id))
      )
      clearActiveConversationIfDeleted(result.deletedIds)
      if (result.deletedIds.length === idsToDelete.length) {
        setIsSelectingChats(false)
      } else {
        setConversationError("Some selected chats could not be deleted.")
      }
    } catch (error) {
      setConversationError(
        error instanceof Error
          ? error.message
          : "Unable to delete the selected chats."
      )
    } finally {
      setIsDeletingChats(false)
    }
  }

  async function handleSignOut() {
    setConversationError("")
    try {
      const result = await authClient.signOut()
      if (result.error) {
        setConversationError(result.error.message ?? "Unable to sign out.")
        return
      }
      router.replace("/login")
      router.refresh()
    } catch (error) {
      setConversationError(
        error instanceof Error ? error.message : "Unable to sign out."
      )
    }
  }

  const normalizedConversationSearchQuery = conversationSearchQuery
    .trim()
    .toLocaleLowerCase()
  const conversationGroups = React.useMemo(() => {
    if (!hasMounted) {
      return []
    }

    const groups = new Map<string, ConversationSummary[]>([
      ["Today", []],
      ["Yesterday", []],
      ["Previous 7 days", []],
      ["Older", []],
    ])
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)
    const previousWeek = new Date(today)
    previousWeek.setDate(previousWeek.getDate() - 7)

    for (const conversation of conversations) {
      if (
        normalizedConversationSearchQuery &&
        !conversation.title
          .toLocaleLowerCase()
          .includes(normalizedConversationSearchQuery)
      ) {
        continue
      }

      const updatedAt = new Date(conversation.updatedAt)
      const group =
        updatedAt >= today
          ? "Today"
          : updatedAt >= yesterday
            ? "Yesterday"
            : updatedAt >= previousWeek
              ? "Previous 7 days"
              : "Older"
      groups.get(group)?.push(conversation)
    }

    return [...groups].filter(([, items]) => items.length > 0)
  }, [conversations, hasMounted, normalizedConversationSearchQuery])

  const userInitials =
    user?.name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") ?? ""
  const welcomeTitle = hasMounted
    ? getTimeBasedGreeting(user?.name)
    : "Welcome to Vertix"

  const lastMessage = messages.at(-1)
  const pendingQuestion =
    lastMessage?.role === "assistant"
      ? lastMessage.parts.find(
          (part): part is Extract<typeof part, { type: "tool-ask_user" }> =>
            part.type === "tool-ask_user" &&
            (part.state === "input-streaming" ||
              part.state === "input-available")
        )
      : undefined

  return (
    <div className="relative flex min-h-0 flex-1 overflow-hidden">
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close sidebar"
          className="fixed inset-0 z-30 bg-black/40 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      <aside
        id="chat-sidebar"
        aria-label="Chat sidebar"
        aria-hidden={!sidebarOpen}
        inert={!sidebarOpen}
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-[min(20rem,30vw)] max-w-[calc(100vw_-_2.5rem)] flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-transform duration-200 max-md:w-72 md:z-20",
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex h-12 shrink-0 items-center justify-between px-3">
          <Link
            href="/"
            className="flex items-center gap-2 text-sm font-semibold tracking-tight"
          >
            <VertixGlyph />
            {projectName ?? "Vertix"}
          </Link>
          <button
            type="button"
            className="inline-flex size-8 items-center justify-center rounded-md text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            aria-label="Close sidebar"
            onClick={() => setSidebarOpen(false)}
          >
            <PanelLeftClose className="size-4" aria-hidden="true" />
          </button>
        </div>

        <div className="px-2 pb-2">
          <button
            type="button"
            onClick={startNewChat}
            className="flex h-9 w-full items-center gap-3 rounded-md bg-sidebar-accent px-3 text-left text-sm font-medium text-sidebar-accent-foreground transition-colors hover:bg-sidebar-accent/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <Plus className="size-4" aria-hidden="true" />
            New chat
          </button>
        </div>

        <nav aria-label="Workspace" className="space-y-0.5 px-2 pb-3">
          {isConversationSearchOpen ? (
            <div className="flex h-9 items-center gap-2 rounded-md bg-sidebar-accent px-2.5 focus-within:ring-2 focus-within:ring-ring">
              <Search
                className="size-4 shrink-0 text-sidebar-foreground/75"
                aria-hidden="true"
              />
              <input
                ref={conversationSearchInputRef}
                type="search"
                value={conversationSearchQuery}
                onChange={(event) =>
                  setConversationSearchQuery(event.currentTarget.value)
                }
                onKeyDown={(event) => {
                  if (event.key === "Escape") {
                    setConversationSearchQuery("")
                    setIsConversationSearchOpen(false)
                  }
                }}
                aria-label="Search conversations"
                placeholder="Search chats"
                className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-sidebar-foreground/55"
              />
              <button
                type="button"
                onClick={() => {
                  setConversationSearchQuery("")
                  setIsConversationSearchOpen(false)
                }}
                aria-label="Close search"
                className="inline-flex size-6 shrink-0 items-center justify-center rounded text-sidebar-foreground/65 hover:bg-sidebar-accent-foreground/10 hover:text-sidebar-foreground focus-visible:outline-2 focus-visible:outline-ring"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setIsConversationSearchOpen(true)
                setIsConversationHistoryOpen(true)
              }}
              className="flex h-9 w-full items-center gap-3 rounded-md px-3 text-left text-sm transition-colors hover:bg-sidebar-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <Search
                className="size-4 text-sidebar-foreground/75"
                aria-hidden="true"
              />
              Search
            </button>
          )}
          <Link
            href="/projects"
            onClick={() => setSidebarOpen(false)}
            aria-current={projectId ? "page" : undefined}
            className={cn(
              "flex h-9 items-center gap-3 rounded-md px-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              projectId
                ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
                : "hover:bg-sidebar-accent"
            )}
          >
            <FolderKanban
              className="size-4 text-sidebar-foreground/75"
              aria-hidden="true"
            />
            Projects
          </Link>
          <button
            type="button"
            onClick={() => setIsPluginDialogOpen(true)}
            className="flex h-9 w-full items-center gap-3 rounded-md px-3 text-left text-sm transition-colors hover:bg-sidebar-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <Puzzle
              className="size-4 text-sidebar-foreground/75"
              aria-hidden="true"
            />
            Plugins
          </button>
          <Link
            href="/skills"
            onClick={() => setSidebarOpen(false)}
            className="flex h-9 w-full items-center gap-3 rounded-md px-3 text-left text-sm transition-colors hover:bg-sidebar-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <Sparkles
              className="size-4 text-sidebar-foreground/75"
              aria-hidden="true"
            />
            Skills
            <ChevronRight
              className="ml-auto size-4 text-sidebar-foreground/65"
              aria-hidden="true"
            />
          </Link>
          <button
            type="button"
            disabled
            title="Schedule is coming soon"
            className="flex h-9 w-full cursor-not-allowed items-center gap-3 rounded-md px-3 text-left text-sm text-sidebar-foreground/50"
          >
            <CalendarDays className="size-4" aria-hidden="true" />
            Schedule
            <span className="ml-auto text-xs">Soon</span>
          </button>
        </nav>

        <nav
          aria-label="Chats and tasks"
          className="min-h-0 flex-1 overflow-y-auto px-2 pb-3"
        >
          {isSelectingChats && (
            <div className="mb-2 flex items-center gap-2 rounded-md border border-sidebar-border bg-sidebar-accent p-2">
              <span
                className="min-w-0 flex-1 text-xs font-medium text-muted-foreground"
                aria-live="polite"
              >
                {selectedConversationIds.length} selected
              </span>
              <button
                type="button"
                onClick={() => {
                  setSelectedConversationIds([])
                  setIsSelectingChats(false)
                }}
                disabled={isDeletingChats}
                className="rounded-md px-2 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={deleteSelectedConversations}
                disabled={
                  selectedConversationIds.length === 0 || isDeletingChats
                }
                className="text-destructive-foreground inline-flex items-center gap-1.5 rounded-md bg-destructive px-2 py-1.5 text-xs font-medium hover:bg-destructive/90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Trash className="size-3.5" aria-hidden="true" />
                {isDeletingChats
                  ? "Deleting..."
                  : `Delete selected (${selectedConversationIds.length})`}
              </button>
            </div>
          )}
          <div className="flex items-start gap-1">
            <details
              className="group min-w-0 flex-1"
              open={isConversationHistoryOpen}
              onToggle={(event) =>
                setIsConversationHistoryOpen(event.currentTarget.open)
              }
            >
              <summary className="flex h-9 cursor-pointer list-none items-center gap-2 rounded-md px-2.5 text-sm font-medium marker:hidden hover:bg-sidebar-accent [&::-webkit-details-marker]:hidden">
                Chats and tasks
                <ChevronRight
                  className="ml-auto size-4 shrink-0 text-sidebar-foreground/70 transition-transform group-open:rotate-90"
                  aria-hidden="true"
                />
              </summary>
              <div className="pt-1">
                {conversationGroups.map(([label, items]) => (
                  <div key={label} className="mb-4">
                    <p className="px-2 py-1.5 text-xs text-sidebar-foreground/60">
                      {label}
                    </p>
                    <div className="space-y-0.5">
                      {items.map((conversation) => (
                        <ConversationHistoryItem
                          key={conversation.id}
                          conversation={conversation}
                          isActive={activeConversationId === conversation.id}
                          isDisabled={isLoadingConversation || isDeletingChats}
                          isSelected={selectedConversationIds.includes(
                            conversation.id
                          )}
                          isSelecting={isSelectingChats}
                          onOpen={() => openConversation(conversation.id)}
                          onDelete={() =>
                            deleteConversationFromHistory(conversation.id)
                          }
                          onToggleSelection={() =>
                            toggleConversationSelection(conversation.id)
                          }
                        />
                      ))}
                    </div>
                  </div>
                ))}
                {conversations.length === 0 && (
                  <p className="px-2 py-2 text-sm text-sidebar-foreground/60">
                    Your conversations will appear here.
                  </p>
                )}
                {normalizedConversationSearchQuery &&
                  conversations.length > 0 &&
                  conversationGroups.length === 0 && (
                    <p className="px-2 py-2 text-sm text-sidebar-foreground/60">
                      No chats match your search.
                    </p>
                  )}
              </div>
            </details>
            <button
              type="button"
              onClick={() => setIsSelectingChats(true)}
              aria-label="Select chats"
              title="Select chats"
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-md text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <MoreHorizontal className="size-4" aria-hidden="true" />
            </button>
          </div>
        </nav>

        <div className="mt-auto border-t border-sidebar-border p-2">
          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger className="flex h-10 w-full items-center gap-2 rounded-md px-2 text-left transition-colors hover:bg-sidebar-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[#c93678] text-xs font-semibold text-white">
                  {userInitials}
                </span>
                <span className="min-w-0 flex-1 truncate text-sm font-medium">
                  {user.name.trim().split(/\s+/)[0]}
                  {usage ? ` · ${usage.planName}` : ""}
                </span>
                <ChevronDown
                  className="size-4 shrink-0 text-sidebar-foreground/65"
                  aria-hidden="true"
                />
              </DropdownMenuTrigger>
              <DropdownMenuContent
                side="top"
                align="start"
                sideOffset={8}
                className="w-72 rounded-xl p-2"
              >
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="px-2 pt-2 pb-3">
                    <span className="block truncate text-sm font-normal text-muted-foreground">
                      {user.email}
                    </span>
                  </DropdownMenuLabel>
                </DropdownMenuGroup>
                <DropdownMenuItem onClick={() => router.push("/settings")}>
                  <Settings className="size-4" aria-hidden="true" />
                  Settings
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setIsPluginDialogOpen(true)}>
                  <Puzzle className="size-4" aria-hidden="true" />
                  Connected tools
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => router.push("/help")}>
                  <CircleHelp className="size-4" aria-hidden="true" />
                  Help
                  <ChevronRight
                    className="ml-auto size-4 text-muted-foreground"
                    aria-hidden="true"
                  />
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => router.push("/pricing")}>
                  <Sparkles className="size-4" aria-hidden="true" />
                  {usage?.plan === "free" ? "Upgrade plan" : "View plans"}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => router.push("/about")}>
                  <CircleHelp className="size-4" aria-hidden="true" />
                  About Vertix
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <div className="flex items-center justify-between gap-3 px-2 py-1.5">
                  <span className="text-sm">Appearance</span>
                  <ThemeSelect />
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleSignOut}>
                  <LogOut className="size-4" aria-hidden="true" />
                  Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <div className="flex items-center gap-2 px-2 py-1">
              <Link
                href="/login"
                className="flex-1 rounded-md bg-sidebar-accent px-3 py-2 text-center text-sm font-medium hover:bg-sidebar-accent/80"
              >
                Sign in
              </Link>
              <Link
                href="/signup"
                className="flex-1 rounded-md px-3 py-2 text-center text-sm text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-sidebar-foreground"
              >
                Sign up
              </Link>
            </div>
          )}
        </div>
      </aside>

      <section
        className={cn(
          "flex min-w-0 flex-1 flex-col transition-[margin] duration-200",
          sidebarOpen && "md:ml-[min(20rem,30vw)]"
        )}
      >
        {!sidebarOpen && (
          <button
            type="button"
            aria-label="Open sidebar"
            aria-expanded={false}
            aria-controls="chat-sidebar"
            onClick={() => setSidebarOpen(true)}
            className="fixed top-3 left-3 z-20 inline-flex size-9 items-center justify-center rounded-md border bg-background/90 text-muted-foreground shadow-sm backdrop-blur transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <PanelLeftOpen className="size-4" aria-hidden="true" />
          </button>
        )}

        {projectId && activeTab !== undefined && onTabChange && (
          <nav
            aria-label="Project workspace"
            className="shrink-0 border-b px-4 sm:px-6"
          >
            <div className="mx-auto flex w-full max-w-4xl items-center justify-between gap-3">
              <div
                role="group"
                aria-label="Project views"
                className="flex gap-5"
              >
                <button
                  type="button"
                  aria-pressed={activeTab === "chats"}
                  onClick={() => onTabChange("chats")}
                  className={cn(
                    "-mb-px inline-flex h-11 items-center gap-2 border-b-2 px-1 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                    activeTab === "chats"
                      ? "border-foreground text-foreground"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  )}
                >
                  <MessageSquare className="size-4" aria-hidden="true" />
                  Chat
                </button>
                <button
                  type="button"
                  aria-pressed={activeTab === "sources"}
                  onClick={() => onTabChange("sources")}
                  className={cn(
                    "-mb-px inline-flex h-11 items-center gap-2 border-b-2 px-1 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                    activeTab === "sources"
                      ? "border-foreground text-foreground"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  )}
                >
                  <FileTextIcon className="size-4" aria-hidden="true" />
                  Sources
                  <span className="rounded-full bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">
                    {sources?.length ?? 0}
                  </span>
                </button>
              </div>
              {onProjectSettingsOpen && (
                <button
                  type="button"
                  onClick={onProjectSettingsOpen}
                  className="inline-flex h-9 shrink-0 items-center gap-2 rounded-lg border px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <Settings className="size-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Project settings</span>
                  <span className="sr-only sm:hidden">Project settings</span>
                </button>
              )}
            </div>
          </nav>
        )}

        {projectId && activeTab === "sources" && (
          <ProjectSourcesPanel
            sources={sources ?? []}
            isUploading={isUploading ?? false}
            projectError={projectError}
            notice={notice}
            removingSourceId={removingSourceId}
            removeSource={removeSource}
            chooseSourceFile={chooseSourceFile}
          />
        )}
        <div
          style={{
            display: projectId && activeTab === "sources" ? "none" : undefined,
          }}
          className={cn(
            "mx-auto flex min-h-0 w-full flex-1 flex-col md:grid md:grid-cols-1 md:transition-[grid-template-rows] md:duration-700 md:ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:md:transition-none",
            messages.length === 0
              ? "justify-center overflow-y-auto md:grid-rows-[minmax(0,1fr)_auto_minmax(0,1fr)] md:justify-normal md:overflow-hidden"
              : "md:grid-rows-[minmax(0,1fr)_auto_minmax(0,0fr)]"
          )}
        >
          {messages.length === 0 ? (
            <div className="flex w-full items-center justify-center px-4 py-4 sm:px-6 md:hidden">
              <Empty className="max-w-3xl flex-none gap-3 px-3 py-4 sm:gap-4 sm:px-6">
                <EmptyHeader>
                  <EmptyTitle className="text-2xl font-semibold sm:text-3xl">
                    {welcomeTitle}
                  </EmptyTitle>
                  <EmptyDescription>
                    I&apos;m Vertix. Ask anything or choose a prompt to get
                    started.
                  </EmptyDescription>
                </EmptyHeader>
                <EmptyContent>
                  {suggestionsLoading && (
                    <div
                      className="flex flex-wrap justify-center gap-2"
                      role="status"
                      aria-label={suggestionLoadingLabel}
                    >
                      <span className="sr-only">
                        {suggestionLoadingMessage}
                      </span>
                      {[28, 36, 24, 32].map((width, index) => (
                        <span
                          key={`${width}-${index}`}
                          aria-hidden="true"
                          className="h-8 rounded-full border bg-muted motion-safe:animate-pulse"
                          style={{ width: `${width * 4}px` }}
                        />
                      ))}
                    </div>
                  )}
                  {!suggestionsLoading && visibleSuggestions.length > 0 && (
                    <Suggestions
                      suggestions={visibleSuggestions}
                      onSelect={(suggestion) =>
                        sendPrompt(
                          suggestion.prompt,
                          [],
                          suggestion.askUserFirst
                        )
                      }
                    />
                  )}
                  {currentSuggestionError && (
                    <p className="text-xs text-destructive" role="alert">
                      {currentSuggestionError} {suggestionFallbackMessage}
                    </p>
                  )}
                </EmptyContent>
              </Empty>
            </div>
          ) : (
            <MessageScrollerProvider autoScroll>
              <MessageScroller className="flex-1">
                <MessageScrollerViewport>
                  <MessageScrollerContent className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 sm:px-6">
                    {messages.map((message) => (
                      <MessageScrollerItem
                        key={message.id}
                        messageId={message.id}
                        scrollAnchor={message.role === "user"}
                      >
                        <ChatMessage
                          message={message}
                          isStreaming={isBusy && message.id === lastMessage?.id}
                          onToolApproval={respondToToolApproval}
                          onQuestionSubmit={submitTextQuestionnaire}
                          onRegenerateImage={
                            !isBusy
                              ? ({ prompt, aspectRatio, imageSize }) => {
                                  const options = { aspectRatio, imageSize }
                                  setImageGenerationOptions(options)
                                  void sendPrompt(
                                    `Generate an image using the generate_image tool. Use exactly this image prompt:\n\n${prompt}`,
                                    [],
                                    false,
                                    activePluginIds,
                                    parallelSearchEnabled,
                                    academicResearchEnabled,
                                    stockChartEnabled,
                                    webSearchEnabled,
                                    codeExecutionEnabled,
                                    agentModeEnabled,
                                    canvasEnabled,
                                    options
                                  )
                                }
                              : undefined
                          }
                          onRetry={
                            !isBusy && message.id === lastMessage?.id
                              ? () =>
                                  regenerate({
                                    messageId: message.id,
                                    body: {
                                      model: effectiveModel,
                                      ...getImageGenerationRequestOptions(
                                        imageGenerationOptions
                                      ),
                                      agentMode: agentModeEnabled,
                                      conversationId: activeConversationId,
                                      ...(projectId ? { projectId } : {}),
                                      pluginIds: activePluginIds,
                                      parallelSearchEnabled,
                                      academicResearchEnabled,
                                      stockChartEnabled,
                                      codeExecutionEnabled,
                                      canvasEnabled,
                                    },
                                  })
                              : undefined
                          }
                        />
                      </MessageScrollerItem>
                    ))}
                    {status === "submitted" && (
                      <MessageScrollerItem messageId="thinking">
                        <Message>
                          <MessageContent>
                            <Trace>
                              <TraceLine>
                                <TraceIcon>
                                  <GridFullWaveLoader
                                    dotSize={2}
                                    gap={2}
                                    speed={2.6}
                                    color="#c0c0c0"
                                    bloom
                                  />
                                </TraceIcon>
                                <TraceTitle>Working</TraceTitle>
                              </TraceLine>
                            </Trace>
                          </MessageContent>
                        </Message>
                      </MessageScrollerItem>
                    )}
                  </MessageScrollerContent>
                  {pendingQuestion && (
                    <QuestionCard
                      part={pendingQuestion}
                      onAnswer={(toolCallId, answer) =>
                        addToolOutput({
                          tool: "ask_user",
                          toolCallId,
                          output: answer,
                          options: {
                            body: {
                              model: effectiveModel,
                              ...getImageGenerationRequestOptions(
                                imageGenerationOptions
                              ),
                              agentMode: agentModeEnabled,
                              conversationId: activeConversationId,
                              ...(projectId ? { projectId } : {}),
                              pluginIds: activePluginIds,
                              parallelSearchEnabled,
                              academicResearchEnabled,
                              stockChartEnabled,
                              codeExecutionEnabled,
                              canvasEnabled,
                            },
                          },
                        })
                      }
                    />
                  )}
                </MessageScrollerViewport>
                <MessageScrollerButton />
              </MessageScroller>
            </MessageScrollerProvider>
          )}

          <div className="mx-auto flex w-full max-w-4xl flex-col gap-2 px-4 pb-4 sm:px-6 sm:pb-6 md:col-start-1 md:row-start-2 lg:px-8">
            {(error || conversationError) && (
              <Alert variant="destructive">
                <AlertTitle>Request failed</AlertTitle>
                <AlertDescription>
                  {conversationError || error?.message}
                </AlertDescription>
              </Alert>
            )}
            <PromptForm
              key={hasPaidFeatures ? "paid" : "free"}
              models={models}
              model={effectiveModel}
              onModelChange={setModel}
              isBusy={isBusy}
              userId={user?.id ?? null}
              onRequireAuth={() => router.push("/login")}
              githubConnectionResult={githubConnectionResult}
              googleConnectionResult={googleConnectionResult}
              googleMcpConnectionResult={googleMcpConnectionResult}
              notionConnectionResult={notionConnectionResult}
              slackConnectionResult={slackConnectionResult}
              figmaConnectionResult={figmaConnectionResult}
              parallelSearchEnabled={parallelSearchEnabled}
              parallelSearchConfigured={parallelSearchConfigured}
              academicResearchEnabled={academicResearchEnabled}
              academicResearchConfigured={parallelSearchConfigured}
              onAcademicResearchEnabledChange={setAcademicResearchEnabled}
              stockChartEnabled={stockChartEnabled}
              stockChartConfigured={stockChartConfigured}
              onStockChartEnabledChange={setStockChartEnabled}
              webSearchEnabled={webSearchEnabled}
              webSearchConfigured={webSearchConfigured}
              codeExecutionEnabled={codeExecutionEnabled}
              codeExecutionConfigured={codeExecutionConfigured}
              agentModeEnabled={agentModeEnabled}
              agentModeConfigured={agentModeConfigured}
              paidFeaturesEnabled={hasPaidFeatures}
              onAgentModeEnabledChange={setAgentModeEnabled}
              canvasEnabled={canvasEnabled}
              onCanvasEnabledChange={setCanvasEnabled}
              onCodeExecutionEnabledChange={setCodeExecutionEnabled}
              onParallelSearchEnabledChange={setParallelSearchEnabled}
              onWebSearchEnabledChange={setWebSearchEnabled}
              isPluginDialogOpen={isPluginDialogOpen}
              onPluginDialogOpenChange={(open) => setIsPluginDialogOpen(open)}
              onSubmit={(
                text,
                files,
                pluginIds,
                useParallelSearch,
                useWebSearch,
                useCodeExecution,
                useAgentMode,
                useCanvas
              ) =>
                sendPrompt(
                  text,
                  files,
                  false,
                  pluginIds,
                  useParallelSearch,
                  academicResearchEnabled,
                  stockChartEnabled,
                  useWebSearch,
                  useCodeExecution,
                  useAgentMode,
                  useCanvas
                )
              }
              onStop={() => stop()}
            />
            {messages.length === 0 && (
              <div className="hidden justify-center pb-1 md:flex">
                {suggestionsLoading && (
                  <p
                    className="text-xs text-muted-foreground"
                    role="status"
                    aria-label={suggestionLoadingLabel}
                  >
                    {suggestionLoadingMessage}
                  </p>
                )}
                {!suggestionsLoading && visibleSuggestions.length > 0 && (
                  <Suggestions
                    suggestions={visibleSuggestions}
                    onSelect={(suggestion) =>
                      sendPrompt(suggestion.prompt, [], suggestion.askUserFirst)
                    }
                  />
                )}
                {currentSuggestionError && (
                  <p className="text-xs text-destructive" role="alert">
                    {currentSuggestionError} {suggestionFallbackMessage}
                  </p>
                )}
              </div>
            )}
          </div>
          <div aria-hidden="true" className="hidden min-h-0 md:block" />
        </div>
      </section>
    </div>
  )
}
