"use client"

import { type AcademicResearchToolPart } from "@/tools"
import { FileSearchIcon } from "@/components/coolicons"
import { StatusIcon } from "@/components/status-icon"
import {
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceDescription,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@/components/ui/trace"
import { safeHttpUrl } from "@/lib/shared/utils"

export function AcademicResearchPart({
  part,
  isStreaming,
}: {
  part: AcademicResearchToolPart
  isStreaming: boolean
}) {
  if (part.state === "output-error") {
    return (
      <TraceLine status="error">
        <TraceIcon>
          <StatusIcon status="error" icon={FileSearchIcon} />
        </TraceIcon>
        <TraceTitle>Academic search failed: {part.errorText}</TraceTitle>
      </TraceLine>
    )
  }

  if (part.state !== "output-available") {
    return (
      <TraceLine status={isStreaming ? "running" : "pending"}>
        <TraceIcon>
          <StatusIcon
            status={isStreaming ? "running" : undefined}
            icon={FileSearchIcon}
          />
        </TraceIcon>
        <TraceTitle>
          {isStreaming ? "Searching academic sources" : "Academic search"}
          {part.input?.query ? `: ${part.input.query}` : ""}
        </TraceTitle>
      </TraceLine>
    )
  }

  const { query, results } = part.output

  return (
    <TraceCollapsible>
      <TraceCollapsibleTrigger>
        <TraceLine>
          <TraceIcon>
            <StatusIcon icon={FileSearchIcon} />
          </TraceIcon>
          <TraceTitle>Academic Research</TraceTitle>
          <TraceDescription>
            {results.length} {results.length === 1 ? "source" : "sources"}
          </TraceDescription>
        </TraceLine>
      </TraceCollapsibleTrigger>
      <TraceCollapsibleContent className="space-y-3">
        <p className="text-xs text-muted-foreground">{query}</p>
        {results.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            No academic sources were returned for this search.
          </p>
        ) : (
          <div className="space-y-3">
            {results.map((result, index) => {
              const url = safeHttpUrl(result.url)
              return (
                <article
                  key={`${result.url}-${index}`}
                  className="min-w-0 space-y-1 border-b pb-3 last:border-0 last:pb-0"
                >
                  {url ? (
                    <a
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      className="break-words text-sm font-medium hover:underline"
                    >
                      {result.title || result.url}
                    </a>
                  ) : (
                    <p className="break-words text-sm font-medium">
                      {result.title || result.url}
                    </p>
                  )}
                  {result.publish_date && (
                    <p className="text-xs text-muted-foreground">
                      {result.publish_date}
                    </p>
                  )}
                  {result.content && (
                    <p className="whitespace-pre-wrap text-xs leading-relaxed text-muted-foreground">
                      {result.content}
                    </p>
                  )}
                </article>
              )
            })}
          </div>
        )}
      </TraceCollapsibleContent>
    </TraceCollapsible>
  )
}
