import { tool } from "ai"
import { z } from "zod"

import { getParallelClient } from "@/lib/ai/parallel"
import { safeHttpUrl } from "@/lib/shared/utils"

const AcademicResearchInputSchema = z.object({
  query: z
    .string()
    .trim()
    .min(3)
    .max(500)
    .describe("Research question or topic to investigate."),
  search_queries: z
    .array(z.string().trim().min(3).max(200))
    .min(1)
    .max(3)
    .optional()
    .describe(
      "Optional 1-3 focused academic search queries. When omitted, focused queries are generated from the research question."
    ),
})

const AcademicResearchOutputSchema = z.object({
  query: z.string(),
  results: z.array(
    z.object({
      url: z.string().url(),
      title: z.string(),
      content: z.string(),
      publish_date: z.string().optional(),
    })
  ),
  search_id: z.string(),
})

export function createAcademicResearchTool() {
  const parallel = getParallelClient()
  if (!parallel) {
    throw new Error("Academic research requires PARALLEL_API_KEY.")
  }

  return tool({
    description:
      "Search for academic and scholarly research using Parallel AI advanced search. Prefer peer-reviewed papers, systematic reviews, and primary research; identify preprints or non-peer-reviewed sources as such. Use when the user asks for academic research, literature reviews, or scholarly evidence.",
    inputSchema: AcademicResearchInputSchema,
    outputSchema: AcademicResearchOutputSchema,
    execute: async ({ query, search_queries }) => {
      const queries = search_queries ?? [
        `${query} academic research studies`,
        `${query} peer reviewed journal literature review`,
        `${query} primary research findings`,
      ]
      const searchResult = await parallel.search({
        search_queries: queries,
        objective: `Find reliable scholarly and academic sources about: ${query}. Prioritize peer-reviewed work, systematic reviews, and primary research. Include relevant publication dates, and distinguish preprints from peer-reviewed publications where known.`,
        mode: "advanced",
        max_chars_total: 8_000,
      })

      return {
        query,
        search_id: searchResult.search_id,
        results: (searchResult.results ?? [])
          .map((result) => ({
            url: safeHttpUrl(result.url),
            title: result.title || "",
            content: (result.excerpts ?? []).join(" ").slice(0, 1_800),
            publish_date: result.publish_date || undefined,
          }))
          .filter(
            (
              result
            ): result is typeof result & {
              url: string
            } => result.url !== undefined
          )
          .slice(0, 10),
      }
    },
  })
}
