"use client"

import * as React from "react"

import {
  type ChatMessagePart,
  type ChatUIMessage,
  type TextMessagePart,
} from "@/tools"
import { MessageActions } from "@/components/message-actions"
import { AskUserPart } from "@/components/parts/ask-user-part"
import { AcademicResearchPart } from "@/components/parts/academic-research-part"
import { GithubRepoPart } from "@/components/parts/github-repo-part"
import { GitHubPluginPart } from "@/components/parts/github-plugin-part"
import { GooglePluginPart } from "@/components/parts/google-plugin-part"
import {
  FigmaPluginPart,
  GoogleMcpPluginPart,
  NotionPluginPart,
  SlackPluginPart,
} from "@/components/parts/notion-plugin-part"
import { ReasoningPart } from "@/components/parts/reasoning-part"
import { ParallelWebPart } from "@/components/parts/parallel-web-part"
import { WebSearchPart } from "@/components/parts/web-search-part"
import { ResearchPart } from "@/components/parts/research-part"
import {
  CanvasPart,
  ExtractDocumentPart,
  GenerateFilePart,
  MemoryPart,
  PlanPart,
  PresentReportPart,
} from "@/components/parts/agent-tools-part"
import { CodeExecutionPart } from "@/components/parts/code-execution-part"
import { ChartPart } from "@/components/parts/chart-part"
import { ReactCanvasPart } from "@/components/parts/react-canvas-part"
import { SourcesPart } from "@/components/parts/sources-part"
import { TextPart } from "@/components/parts/text-part"
import { IMAGE_ASPECT_RATIOS, IMAGE_SIZES } from "@/lib/ai/models"
import {
  Attachment,
  AttachmentAction,
  AttachmentContent,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentTitle,
} from "@/components/ui/attachment"
import { Bubble, BubbleContent } from "@/components/ui/bubble"
import { Message, MessageContent } from "@/components/ui/message"
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceDescription,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@/components/ui/trace"
import { StatusIcon } from "@/components/status-icon"
import { useMessageScroller } from "@/components/ui/message-scroller"
import {
  ExternalLinkIcon,
  DownloadIcon,
  FileIcon,
  LoaderCircleIcon,
  RouteIcon,
  SparklesIcon,
} from "@/components/coolicons"

type StepPart = Extract<
  ChatMessagePart,
  {
    type:
      | "reasoning"
      | "tool-github_repo"
      | "tool-ask_user"
      | "tool-parallel_search"
      | "tool-parallel_extract"
      | "tool-web_search"
      | "tool-executeCode"
      | "tool-github_issues"
      | "tool-github_pull_requests"
      | "tool-github_repository"
      | "tool-google_docs"
      | "tool-google_sheets"
      | "dynamic-tool"
      | "tool-research"
      | "tool-academic_research"
      | "tool-searchMemories"
      | "tool-addMemory"
      | "tool-extract_document"
      | "tool-generate_file"
      | "tool-create_plan"
  }
>

type StandaloneVisualPart = Extract<
  ChatMessagePart,
  {
    type:
      | "tool-create_canvas"
      | "tool-create_react_canvas"
      | "tool-create_chart"
      | "tool-stock_chart"
      | "tool-generate_image"
      | "tool-present_report"
  }
>

type ImageMessagePart = Extract<ChatMessagePart, { type: "file" }>
type ImageGenerationToolPart = Extract<
  ChatMessagePart,
  { type: "tool-generate_image" }
>
type ImageGenerationOutput = NonNullable<ImageGenerationToolPart["output"]>
type CompletedImageGenerationToolPart = ImageGenerationToolPart & {
  output: ImageGenerationOutput
}
type GeneratedImage = Pick<ImageMessagePart, "url" | "mediaType"> & {
  filename?: string
}

export function ChatMessage({
  message,
  isStreaming = false,
  onRetry,
  onToolApproval,
  onQuestionSubmit,
  onRegenerateImage,
}: {
  message: ChatUIMessage
  isStreaming?: boolean
  onRetry?: () => void
  onToolApproval: (approvalId: string, approved: boolean) => void
  onQuestionSubmit?: (answers: { question: string; answer: string }[]) => void
  onRegenerateImage?: (request: {
    prompt: string
    aspectRatio: ImageGenerationOutput["aspectRatio"]
    imageSize: ImageGenerationOutput["imageSize"]
  }) => void
}) {
  const [traceOpenStates, setTraceOpenStates] = React.useState<
    Record<number, boolean>
  >({})
  const { scrollToMessage } = useMessageScroller()
  const lastScrolledReasoning = React.useRef<string | null>(null)
  const reasoningParts = message.parts.filter(
    (part) => part.type === "reasoning"
  )
  const streamingReasoningIndex = isStreaming
    ? reasoningParts.findIndex((part) => part.state === "streaming")
    : -1

  React.useEffect(() => {
    if (!isStreaming) {
      lastScrolledReasoning.current = null
      return
    }
    if (streamingReasoningIndex < 0) return

    const reasoningKey = `${message.id}:${streamingReasoningIndex}`
    if (lastScrolledReasoning.current === reasoningKey) return

    lastScrolledReasoning.current = reasoningKey
    scrollToMessage(message.id, {
      align: "start",
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    })
  }, [isStreaming, message.id, scrollToMessage, streamingReasoningIndex])

  if (message.role === "user") {
    const files = message.parts.filter((part) => part.type === "file")
    const text = message.parts
      .filter((part) => part.type === "text")
      .map((part) => part.text)
      .join("")

    return (
      <Message align="end">
        <MessageContent>
          {files.length > 0 && (
            <AttachmentGroup className="justify-end">
              {files.map((file, index) => {
                const isImage = file.mediaType.startsWith("image/")
                const filename = file.filename ?? "Attached file"
                const key = `${filename}-${index}`

                // Preview the stored blob image and link to the full file.
                if (isImage) {
                  return (
                    <Attachment
                      key={key}
                      orientation="vertical"
                      className="max-w-56"
                    >
                      <AttachmentMedia variant="image">
                        <a
                          href={file.url}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`Open ${filename}`}
                          className="block h-full w-full"
                        >
                          {/* Blob URLs render reliably with a plain img tag. */}
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={file.url}
                            alt={filename}
                            className="h-full w-full object-cover"
                          />
                        </a>
                      </AttachmentMedia>
                      <AttachmentContent>
                        <AttachmentTitle>{filename}</AttachmentTitle>
                      </AttachmentContent>
                    </Attachment>
                  )
                }

                return (
                  <Attachment key={key} size="sm" className="max-w-56">
                    <AttachmentMedia variant="icon">
                      <FileIcon aria-hidden="true" />
                    </AttachmentMedia>
                    <AttachmentContent>
                      <a
                        href={file.url}
                        target="_blank"
                        rel="noreferrer"
                        className="block min-w-0 hover:underline"
                      >
                        <AttachmentTitle>{filename}</AttachmentTitle>
                      </a>
                    </AttachmentContent>
                    <AttachmentAction
                      render={
                        <a href={file.url} target="_blank" rel="noreferrer" />
                      }
                      nativeButton={false}
                      aria-label={`Open ${filename}`}
                    >
                      <ExternalLinkIcon />
                    </AttachmentAction>
                  </Attachment>
                )
              })}
            </AttachmentGroup>
          )}
          {text && (
            <Bubble align="end" variant="muted">
              <BubbleContent>{text}</BubbleContent>
            </Bubble>
          )}
        </MessageContent>
      </Message>
    )
  }

  const blocks = groupParts(message.parts)
  const text = blocks
    .flatMap((block) =>
      Array.isArray(block) ||
      isStandaloneVisualPart(block) ||
      isImagePart(block)
        ? []
        : block.text
    )
    .join("\n\n")

  return (
    <Message align="start">
      <MessageContent>
        {blocks.map((block, index) => {
          const traceStep =
            blocks.slice(0, index).filter(Array.isArray).length + 1
          const hasToolCalls =
            Array.isArray(block) &&
            block.some((part) => part.type !== "reasoning")
          return Array.isArray(block) ? (
            <TraceCollapsible
              key={index}
              open={traceOpenStates[index] ?? isStreaming}
              onOpenChange={(open) =>
                setTraceOpenStates((current) => ({
                  ...current,
                  [index]: open,
                }))
              }
              className="max-w-full"
            >
              <TraceCollapsibleTrigger>
                <TraceLine>
                  <TraceIcon>
                    {isStreaming && hasToolCalls ? (
                      <LoaderCircleIcon
                        className="size-4 animate-spin motion-reduce:animate-none"
                        aria-hidden="true"
                      />
                    ) : (
                      <RouteIcon />
                    )}
                  </TraceIcon>
                  <TraceTitle>
                    {isStreaming && hasToolCalls
                      ? "Working"
                      : traceStep === 1
                        ? "Activity"
                        : `Step ${traceStep}`}
                  </TraceTitle>
                  <TraceDescription>
                    {block.filter(isCompletedStep).length} of {block.length}{" "}
                    complete
                  </TraceDescription>
                </TraceLine>
              </TraceCollapsibleTrigger>
              <TraceCollapsibleContent className="flex flex-col gap-2">
                <Trace>
                  {block.map((part, partIndex) => {
                    switch (part.type) {
                      case "reasoning":
                        return (
                          <ReasoningPart
                            key={partIndex}
                            part={part}
                            isStreaming={isStreaming}
                            duration={
                              message.metadata?.reasoningDurations?.[
                                reasoningParts.indexOf(part)
                              ]
                            }
                            partNumber={reasoningParts.indexOf(part) + 1}
                          />
                        )
                      case "tool-github_repo":
                        return (
                          <GithubRepoPart
                            key={part.toolCallId}
                            part={part}
                            isStreaming={isStreaming}
                          />
                        )
                      case "tool-ask_user":
                        return <AskUserPart key={part.toolCallId} part={part} />
                      case "tool-parallel_search":
                      case "tool-parallel_extract":
                        return (
                          <ParallelWebPart
                            key={part.toolCallId}
                            part={part}
                            isStreaming={isStreaming}
                          />
                        )
                      case "tool-web_search":
                        return (
                          <WebSearchPart
                            key={part.toolCallId}
                            part={part}
                            isStreaming={isStreaming}
                          />
                        )
                      case "tool-executeCode":
                        return (
                          <CodeExecutionPart
                            key={part.toolCallId}
                            part={part}
                            isStreaming={isStreaming}
                          />
                        )
                      case "tool-github_issues":
                      case "tool-github_pull_requests":
                      case "tool-github_repository":
                        return (
                          <GitHubPluginPart
                            key={part.toolCallId}
                            part={part}
                            onApproval={onToolApproval}
                          />
                        )
                      case "tool-google_docs":
                      case "tool-google_sheets":
                        return (
                          <GooglePluginPart
                            key={part.toolCallId}
                            part={part}
                            onApproval={onToolApproval}
                          />
                        )
                      case "dynamic-tool":
                        return part.toolName.startsWith("gmail-") ||
                          part.toolName.startsWith("drive-") ? (
                          <GoogleMcpPluginPart
                            key={part.toolCallId}
                            part={part}
                            provider={
                              part.toolName.startsWith("gmail-")
                                ? "Gmail"
                                : "Google Drive"
                            }
                            onApproval={onToolApproval}
                          />
                        ) : part.toolName.startsWith("notion-") ||
                          /^slack[-_]/.test(part.toolName) ||
                          part.toolName.startsWith("figma-") ? (
                          part.toolName.startsWith("notion-") ? (
                            <NotionPluginPart
                              key={part.toolCallId}
                              part={part}
                              onApproval={onToolApproval}
                            />
                          ) : /^slack[-_]/.test(part.toolName) ? (
                            <SlackPluginPart
                              key={part.toolCallId}
                              part={part}
                              onApproval={onToolApproval}
                            />
                          ) : (
                            <FigmaPluginPart
                              key={part.toolCallId}
                              part={part}
                              onApproval={onToolApproval}
                            />
                          )
                        ) : (
                          <TraceLine
                            key={part.toolCallId}
                            status={
                              part.state === "output-error"
                                ? "error"
                                : part.state === "output-available"
                                  ? undefined
                                  : "running"
                            }
                          >
                            <TraceIcon>
                              <StatusIcon
                                status={
                                  part.state === "output-error"
                                    ? "error"
                                    : part.state === "output-available"
                                      ? undefined
                                      : "running"
                                }
                                icon={SparklesIcon}
                              />
                            </TraceIcon>
                            <TraceTitle>
                              {part.state === "output-available"
                                ? `Used ${formatToolName(part.toolName)}`
                                : part.state === "output-error"
                                  ? `Failed: ${formatToolName(part.toolName)}`
                                  : `Using ${formatToolName(part.toolName)}`}
                            </TraceTitle>
                          </TraceLine>
                        )
                      case "tool-research":
                        return (
                          <ResearchPart
                            key={part.toolCallId}
                            part={part}
                            isStreaming={isStreaming}
                          />
                        )
                      case "tool-academic_research":
                        return (
                          <AcademicResearchPart
                            key={part.toolCallId}
                            part={part}
                            isStreaming={isStreaming}
                          />
                        )
                      case "tool-searchMemories":
                      case "tool-addMemory":
                        return (
                          <MemoryPart
                            key={part.toolCallId}
                            part={part}
                            isStreaming={isStreaming}
                          />
                        )
                      case "tool-extract_document":
                        return (
                          <ExtractDocumentPart
                            key={part.toolCallId}
                            part={part}
                            isStreaming={isStreaming}
                          />
                        )
                      case "tool-generate_file":
                        return (
                          <GenerateFilePart
                            key={part.toolCallId}
                            part={part}
                            isStreaming={isStreaming}
                          />
                        )
                      case "tool-create_plan":
                        return (
                          <PlanPart
                            key={part.toolCallId}
                            part={part}
                            isStreaming={isStreaming}
                          />
                        )
                    }
                  })}
                </Trace>
              </TraceCollapsibleContent>
            </TraceCollapsible>
          ) : isStandaloneVisualPart(block) ? (
            block.type === "tool-create_canvas" ? (
              <CanvasPart
                key={block.toolCallId}
                part={block}
                isStreaming={isStreaming}
              />
            ) : block.type === "tool-create_react_canvas" ? (
              <ReactCanvasPart
                key={block.toolCallId}
                part={block}
                isStreaming={isStreaming}
              />
            ) : block.type === "tool-create_chart" ||
              block.type === "tool-stock_chart" ? (
              <ChartPart
                key={block.toolCallId}
                part={block}
                isStreaming={isStreaming}
              />
            ) : block.type === "tool-present_report" ? (
              <PresentReportPart
                key={block.toolCallId}
                part={block}
                isStreaming={isStreaming}
              />
            ) : block.state === "output-available" && block.output ? (
              <ImageGenerationOutput
                key={block.toolCallId}
                part={block}
                onRegenerate={onRegenerateImage}
              />
            ) : (
              <TraceLine
                key={block.toolCallId}
                status={
                  block.state === "output-error"
                    ? "error"
                    : isStreaming
                      ? "running"
                      : "pending"
                }
              >
                <TraceIcon>
                  <StatusIcon
                    status={
                      block.state === "output-error"
                        ? "error"
                        : isStreaming
                          ? "running"
                          : undefined
                    }
                    icon={SparklesIcon}
                  />
                </TraceIcon>
                <TraceTitle>
                  {block.state === "output-error"
                    ? `Image generation failed: ${block.errorText}`
                    : isStreaming
                      ? "Generating image"
                      : "Image generation"}
                </TraceTitle>
              </TraceLine>
            )
          ) : isImagePart(block) ? (
            <ImageOutputPart key={index} part={block} />
          ) : (
            <TextPart
              key={index}
              part={block}
              isStreaming={isStreaming}
              onQuestionSubmit={onQuestionSubmit}
            />
          )
        })}
        {!isStreaming && <SourcesPart parts={message.parts} />}
        {!isStreaming && text && (
          <MessageActions text={text} onRetry={onRetry} />
        )}
      </MessageContent>
    </Message>
  )
}

function ImageOutputPart({ part }: { part: GeneratedImage }) {
  const [status, setStatus] = React.useState("")
  const filename =
    part.filename ??
    `generated-image.${part.mediaType.split("/")[1]?.split("+")[0] ?? "png"}`

  async function getImageFile() {
    const response = await fetch(part.url)
    if (!response.ok) throw new Error("Unable to download this image.")
    const blob = await response.blob()
    return new File([blob], filename, {
      type: part.mediaType || blob.type || "image/png",
    })
  }

  async function downloadImage() {
    setStatus("")
    try {
      const file = await getImageFile()
      const objectUrl = URL.createObjectURL(file)
      const link = document.createElement("a")
      link.href = objectUrl
      link.download = filename
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
    } catch (error) {
      setStatus(
        error instanceof Error
          ? error.message
          : "Unable to download this image."
      )
    }
  }

  async function shareImage() {
    setStatus("")
    if (!navigator.share) {
      setStatus("Image sharing is not supported in this browser.")
      return
    }

    try {
      const file = await getImageFile()
      if (navigator.canShare && !navigator.canShare({ files: [file] })) {
        setStatus("Image sharing is not supported in this browser.")
        return
      }
      await navigator.share({ files: [file], title: filename })
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return
      setStatus(
        error instanceof Error ? error.message : "Unable to share this image."
      )
    }
  }

  return (
    <figure className="w-full max-w-xl overflow-hidden rounded-xl border bg-card">
      <a
        href={part.url}
        target="_blank"
        rel="noreferrer"
        aria-label={`Preview ${filename} in a new tab`}
        className="block bg-muted/40"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={part.url}
          alt={filename}
          className="max-h-144 w-full object-contain"
        />
      </a>
      <figcaption className="flex flex-wrap items-center gap-2 px-3 py-2">
        <span className="min-w-0 flex-1 truncate text-sm font-medium">
          {filename}
        </span>
        <button
          type="button"
          onClick={() => void downloadImage()}
          className="inline-flex min-h-8 items-center gap-1.5 rounded-md px-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <DownloadIcon className="size-4" aria-hidden="true" />
          Download
        </button>
        <button
          type="button"
          onClick={() => void shareImage()}
          className="inline-flex min-h-8 items-center rounded-md px-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          Share
        </button>
      </figcaption>
      {status && (
        <p role="status" className="px-3 pb-2 text-xs text-muted-foreground">
          {status}
        </p>
      )}
    </figure>
  )
}

function ImageGenerationOutput({
  part,
  onRegenerate,
}: {
  part: CompletedImageGenerationToolPart
  onRegenerate?: (request: {
    prompt: string
    aspectRatio: ImageGenerationOutput["aspectRatio"]
    imageSize: ImageGenerationOutput["imageSize"]
  }) => void
}) {
  const [aspectRatio, setAspectRatio] = React.useState(part.output.aspectRatio)
  const [imageSize, setImageSize] = React.useState(part.output.imageSize)

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onRegenerate?.({
      prompt: part.input.prompt,
      aspectRatio,
      imageSize,
    })
  }

  return (
    <div className="flex w-full flex-col gap-3">
      {part.output.images.map((image, imageIndex) => (
        <ImageOutputPart
          key={`${part.toolCallId}-${imageIndex}`}
          part={image}
        />
      ))}
      <form
        onSubmit={handleSubmit}
        className="flex flex-wrap items-end gap-3 rounded-xl border bg-card p-3"
      >
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          Aspect ratio
          <select
            value={aspectRatio}
            onChange={(event) =>
              setAspectRatio(
                event.currentTarget
                  .value as ImageGenerationOutput["aspectRatio"]
              )
            }
            className="h-8 rounded-md border bg-background px-2 text-foreground"
          >
            {IMAGE_ASPECT_RATIOS.map((ratio) => (
              <option key={ratio} value={ratio}>
                {ratio}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          Image size
          <select
            value={imageSize}
            onChange={(event) =>
              setImageSize(
                event.currentTarget.value as ImageGenerationOutput["imageSize"]
              )
            }
            className="h-8 rounded-md border bg-background px-2 text-foreground"
          >
            {IMAGE_SIZES.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          disabled={!onRegenerate}
          className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-sm text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
        >
          <SparklesIcon className="size-4" aria-hidden="true" />
          Regenerate
        </button>
      </form>
    </div>
  )
}

// Text splits the steps into runs, and each run of steps gets its own Trace.
function groupParts(parts: ChatMessagePart[]) {
  return mergeTextParts(parts).reduce<
    (TextMessagePart | StepPart[] | StandaloneVisualPart | ImageMessagePart)[]
  >((blocks, part) => {
    if (part.type === "text") {
      if (part.text.trim()) {
        blocks.push(part)
      }
      return blocks
    }

    if (isStandaloneVisualPart(part)) {
      blocks.push(part)
      return blocks
    }

    if (isImagePart(part)) {
      blocks.push(part)
      return blocks
    }

    if (!isStepPart(part)) {
      return blocks
    }

    const last = blocks.at(-1)
    if (Array.isArray(last)) {
      last.push(part)
    } else {
      blocks.push([part])
    }
    return blocks
  }, [])
}

function isImagePart(part: ChatMessagePart): part is ImageMessagePart {
  return part.type === "file" && part.mediaType.startsWith("image/")
}

function isStandaloneVisualPart(
  part: ChatMessagePart
): part is StandaloneVisualPart {
  return (
    part.type === "tool-create_canvas" ||
    part.type === "tool-create_react_canvas" ||
    part.type === "tool-create_chart" ||
    part.type === "tool-stock_chart" ||
    part.type === "tool-generate_image" ||
    part.type === "tool-present_report"
  )
}

function isCompletedStep(part: StepPart) {
  if (part.type === "reasoning") return part.state !== "streaming"
  return part.state === "output-available" || part.state === "output-error"
}

function formatToolName(toolName: string) {
  return toolName
    .replace(/^tool[-_:]/, "")
    .replace(/^tool[-_:]/, "")
    .replace(/[-_:]+/g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/\b\w/g, (character) => character.toUpperCase())
}

function isStepPart(part: ChatMessagePart): part is StepPart {
  // An unanswered question shows in the QuestionCard, not in the Trace.
  if (part.type === "tool-ask_user") {
    return part.state === "output-available" || part.state === "output-error"
  }

  return (
    part.type === "reasoning" ||
    part.type === "tool-github_repo" ||
    part.type === "tool-parallel_search" ||
    part.type === "tool-parallel_extract" ||
    part.type === "tool-web_search" ||
    part.type === "tool-executeCode" ||
    part.type === "tool-github_issues" ||
    part.type === "tool-github_pull_requests" ||
    part.type === "tool-github_repository" ||
    part.type === "tool-google_docs" ||
    part.type === "tool-google_sheets" ||
    part.type === "dynamic-tool" ||
    part.type === "tool-research" ||
    part.type === "tool-academic_research" ||
    part.type === "tool-searchMemories" ||
    part.type === "tool-addMemory" ||
    part.type === "tool-extract_document" ||
    part.type === "tool-generate_file"
  )
}

// Web search replies stream one text part per citation, so join them back
// into one markdown document.
function mergeTextParts(parts: ChatMessagePart[]) {
  return parts
    .filter((part) => part.type !== "source-url")
    .reduce<ChatMessagePart[]>((merged, part) => {
      const last = merged.at(-1)
      if (part.type === "text" && last?.type === "text") {
        merged[merged.length - 1] = { ...part, text: last.text + part.text }
        return merged
      }
      merged.push(part)
      return merged
    }, [])
}
