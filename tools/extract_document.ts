import { tool } from "ai"
import { guardedFetch, readBodyAsText } from "guarded-fetch"
import { z } from "zod"

const MAX_FETCH_BYTES = 2_000_000
const DEFAULT_MAX_CHARACTERS = 10_000
const MAX_CHARACTERS = 20_000

const extractOutputSchema = z.object({
  success: z.boolean(),
  url: z.string().optional(),
  title: z.string().optional(),
  content: z.string().optional(),
  truncated: z.boolean().optional(),
  error: z.string().optional(),
})

type ExtractOutput = z.infer<typeof extractOutputSchema>

function decodeEntities(text: string) {
  return text
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
}

function htmlToText(html: string) {
  return decodeEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/<\/(p|div|section|article|li|tr|h[1-6])>/gi, "\n")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<[^>]+>/g, " ")
  )
    .split("\n")
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .filter(Boolean)
    .join("\n")
}

export const extractDocument = tool({
  description:
    "Fetch a public web page by URL and extract its readable text (title + body). Use to read documents, articles, docs pages, or any URL the user or a search result provided when snippets are not enough. HTML, plain text, and JSON pages are supported; binary files (PDFs, images) are not. Returns at most maxCharacters of text.",
  inputSchema: z.object({
    url: z.string().url().describe("The public http(s) URL to extract"),
    maxCharacters: z
      .number()
      .int()
      .min(500)
      .max(MAX_CHARACTERS)
      .optional()
      .describe("Maximum characters of extracted text to return"),
  }),
  outputSchema: extractOutputSchema,
  execute: async ({ url, maxCharacters }): Promise<ExtractOutput> => {
    const limit = maxCharacters ?? DEFAULT_MAX_CHARACTERS
    let parsed: URL
    try {
      parsed = new URL(url)
    } catch {
      return { success: false, error: "Invalid URL." }
    }

    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return {
        success: false,
        error: "Only http and https URLs are supported.",
      }
    }
    let response: Response
    let contentType: string
    let raw: string
    try {
      response = await guardedFetch(parsed.toString(), {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (compatible; VertixAgent/1.0; +document-extraction)",
          Accept:
            "text/html,application/xhtml+xml,text/plain,application/json;q=0.9",
        },
        timeoutMs: 15_000,
        maxRedirects: 5,
        opaqueErrors: true,
      })
      if (!response.ok) {
        return {
          success: false,
          error: `The page returned HTTP ${response.status}.`,
        }
      }

      contentType = response.headers.get("content-type") ?? ""
      const isHtml = contentType.includes("text/html")
      const isText =
        contentType.includes("text/plain") ||
        contentType.includes("application/json")
      if (
        !isHtml &&
        !isText &&
        !contentType.includes("application/xhtml+xml")
      ) {
        return {
          success: false,
          error: `Unsupported content type "${contentType || "unknown"}". Only HTML, plain text, and JSON pages can be extracted.`,
        }
      }

      raw = await readBodyAsText(response, {
        maxResponseBytes: MAX_FETCH_BYTES,
      })
    } catch (error) {
      return {
        success: false,
        error:
          error instanceof Error && error.name === "GuardedFetchError"
            ? "The URL could not be fetched safely."
            : `Failed to fetch the page: ${error instanceof Error ? error.message : "network error"}`,
      }
    }

    const isHtml = contentType.includes("text/html")
    const titleMatch = raw.match(/<title[^>]*>([\s\S]*?)<\/title>/i)
    const title = titleMatch
      ? decodeEntities(titleMatch[1].replace(/\s+/g, " ").trim())
      : undefined
    const text = isHtml ? htmlToText(raw) : raw

    if (!text.trim()) {
      return { success: false, error: "No readable text could be extracted." }
    }

    return {
      success: true,
      url: parsed.toString(),
      ...(title ? { title } : {}),
      content: text.slice(0, limit),
      truncated: text.length > limit,
    }
  },
})
