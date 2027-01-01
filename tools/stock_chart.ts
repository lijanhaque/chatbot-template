import { tavily } from "@tavily/core"
import { tool } from "ai"
import { z } from "zod"

import { safeHttpUrl } from "../lib/shared/utils"

const PERIODS = ["1d", "5d", "1mo", "3mo", "6mo", "1y", "5y", "max"] as const

export const StockChartInputSchema = z.object({
  symbol: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9.^=-]{1,20}$/, "Enter a valid stock or market symbol.")
    .describe("Stock or market symbol, such as AAPL, MSFT, or ^GSPC."),
  period: z
    .enum(PERIODS)
    .default("1y")
    .describe("Historical chart period. Defaults to one year."),
})

const ChartSchema = z.object({
  title: z.string(),
  summary: z.string().optional(),
  chartType: z.literal("line"),
  categories: z.array(z.string()).min(2).max(12),
  series: z.array(
    z.object({
      name: z.string(),
      values: z.array(z.number()).min(2).max(12),
    })
  ),
})

const StockChartOutputSchema = z.object({
  symbol: z.string(),
  period: z.enum(PERIODS),
  currency: z.string().optional(),
  asOf: z.string(),
  quoteSource: z.string().url(),
  chart: ChartSchema,
  marketContext: z.string().optional(),
  marketNews: z.array(
    z.object({
      title: z.string(),
      url: z.string().url(),
      content: z.string(),
      publishedDate: z.string().optional(),
    })
  ),
})

const YahooChartResponseSchema = z.object({
  chart: z.object({
    result: z
      .array(
        z.object({
          meta: z.object({
            symbol: z.string(),
            currency: z.string().optional(),
            longName: z.string().optional(),
            shortName: z.string().optional(),
          }),
          timestamp: z.array(z.number()),
          indicators: z.object({
            quote: z.array(
              z.object({
                close: z.array(z.number().nullable()).optional(),
              })
            ),
          }),
        })
      )
      .nullable(),
    error: z.unknown().optional().nullable(),
  }),
})

type Period = (typeof PERIODS)[number]

function getPeriodParameters(period: Period) {
  const now = Math.floor(Date.now() / 1000)
  const secondsByPeriod: Record<Exclude<Period, "max">, number> = {
    "1d": 60 * 60 * 24,
    "5d": 60 * 60 * 24 * 5,
    "1mo": 60 * 60 * 24 * 30,
    "3mo": 60 * 60 * 24 * 90,
    "6mo": 60 * 60 * 24 * 180,
    "1y": 60 * 60 * 24 * 365,
    "5y": 60 * 60 * 24 * 365 * 5,
  }
  const intervals: Record<Period, string> = {
    "1d": "5m",
    "5d": "15m",
    "1mo": "1d",
    "3mo": "1d",
    "6mo": "1d",
    "1y": "1wk",
    "5y": "1wk",
    max: "1mo",
  }

  return {
    period1: period === "max" ? 0 : now - secondsByPeriod[period],
    period2: now,
    interval: intervals[period],
  }
}

export function sampleValues<T>(values: T[], limit = 12) {
  const count = Math.min(values.length, limit)
  if (count < 2) return values
  return Array.from({ length: count }, (_, index) => {
    const sourceIndex = Math.round((index * (values.length - 1)) / (count - 1))
    return values[sourceIndex]
  })
}

function formatPrice(value: number) {
  return new Intl.NumberFormat(undefined, {
    maximumFractionDigits: 2,
  }).format(value)
}

export function isStockChartConfigured() {
  return Boolean(process.env.TAVILY_API_KEY?.trim())
}

export function createStockChartTool() {
  const apiKey = process.env.TAVILY_API_KEY?.trim()
  if (!apiKey) {
    throw new Error("Stock chart search requires TAVILY_API_KEY.")
  }

  const financeSearch = tavily({ apiKey })

  return tool({
    description:
      "Create a line chart of historical closing prices for a stock or market symbol, and search Tavily for current finance news and market context. Use when the user asks for a stock chart, price history, or current market research. This is market information, not investment advice.",
    inputSchema: StockChartInputSchema,
    outputSchema: StockChartOutputSchema,
    execute: async ({ symbol, period }) => {
      const periodParameters = getPeriodParameters(period)
      const chartUrl = new URL(
        `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}`
      )
      chartUrl.searchParams.set("period1", String(periodParameters.period1))
      chartUrl.searchParams.set("period2", String(periodParameters.period2))
      chartUrl.searchParams.set("interval", periodParameters.interval)
      chartUrl.searchParams.set("events", "history")

      const [chartResponse, newsResponse] = await Promise.all([
        fetch(chartUrl, {
          cache: "no-store",
          signal: AbortSignal.timeout(15_000),
          headers: { "User-Agent": "chatbot-template stock chart" },
        }),
        financeSearch.search(`${symbol} stock market news financial results`, {
          topic: "finance",
          searchDepth: "advanced",
          maxResults: 5,
          includeAnswer: true,
          timeRange: "month",
        }),
      ])

      if (!chartResponse.ok) {
        throw new Error(
          `Historical prices for ${symbol} could not be retrieved (HTTP ${chartResponse.status}).`
        )
      }

      const parsed = YahooChartResponseSchema.safeParse(
        await chartResponse.json()
      )
      if (!parsed.success) {
        throw new Error(`Historical price data for ${symbol} was invalid.`)
      }

      const result = parsed.data.chart.result?.[0]
      if (!result) {
        throw new Error(`No historical price data was found for ${symbol}.`)
      }

      const closes = result.indicators.quote[0]?.close ?? []
      const prices = result.timestamp.flatMap((timestamp, index) => {
        const close = closes[index]
        return typeof close === "number" && Number.isFinite(close)
          ? [{ timestamp, close }]
          : []
      })
      if (prices.length < 2) {
        throw new Error(
          `There are not enough historical prices to chart ${symbol} for ${period}.`
        )
      }

      const sampledPrices = sampleValues(prices)
      const firstPrice = prices[0].close
      const lastPrice = prices.at(-1)!.close
      const percentageChange =
        firstPrice === 0 ? undefined : ((lastPrice - firstPrice) / firstPrice) * 100
      const dateFormatter = new Intl.DateTimeFormat(undefined, {
        ...(period === "1d" || period === "5d"
          ? { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }
          : { year: "numeric", month: "short", day: "numeric" }),
      })
      const name = result.meta.longName || result.meta.shortName || symbol
      const currency = result.meta.currency
      const currencyLabel = currency ? `${currency} ` : ""
      const summary = [
        `${name} (${result.meta.symbol}) closed at ${currencyLabel}${formatPrice(lastPrice)}.`,
        percentageChange === undefined
          ? undefined
          : `${percentageChange >= 0 ? "Up" : "Down"} ${Math.abs(percentageChange).toFixed(2)}% over this period.`,
        "Chart shows up to 12 evenly sampled closing prices.",
      ]
        .filter(Boolean)
        .join(" ")

      return {
        symbol: result.meta.symbol,
        period,
        currency,
        asOf: dateFormatter.format(new Date(prices.at(-1)!.timestamp * 1000)),
        quoteSource: `https://finance.yahoo.com/quote/${encodeURIComponent(result.meta.symbol)}/history/`,
        chart: {
          title: `${name} (${result.meta.symbol}) closing prices`,
          summary,
          chartType: "line" as const,
          categories: sampledPrices.map(({ timestamp }) =>
            dateFormatter.format(new Date(timestamp * 1000))
          ),
          series: [
            {
              name: currency ? `Close (${currency})` : "Close",
              values: sampledPrices.map(({ close }) => close),
            },
          ],
        },
        marketContext: newsResponse.answer?.slice(0, 1_200) || undefined,
        marketNews: newsResponse.results
          .map((article) => ({
            title: article.title,
            url: safeHttpUrl(article.url),
            content: article.content.slice(0, 1_200),
            publishedDate: article.publishedDate || undefined,
          }))
          .filter(
            (
              article
            ): article is typeof article & {
              url: string
            } => article.url !== undefined
          ),
      }
    },
  })
}
