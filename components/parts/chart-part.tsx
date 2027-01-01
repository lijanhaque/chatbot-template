"use client"

import { type ChartToolPart, type StockChartToolPart } from "@/tools"
import { Table2Icon } from "@/components/coolicons"
import { StatusIcon } from "@/components/status-icon"
import { TraceIcon, TraceLine, TraceTitle } from "@/components/ui/trace"
import { safeHttpUrl } from "@/lib/shared/utils"

const CHART_COLORS = [
  "var(--color-chart-1)",
  "var(--color-chart-2)",
  "var(--color-chart-3)",
  "var(--color-chart-4)",
]

const PLOT = { left: 48, top: 18, right: 620, bottom: 246 }
const CHART_WIDTH = 640
const CHART_HEIGHT = 292

function formatValue(value: number) {
  return new Intl.NumberFormat(undefined, {
    notation: Math.abs(value) >= 1_000 ? "compact" : "standard",
    maximumFractionDigits: 1,
  }).format(value)
}

function formatExactValue(value: number) {
  return new Intl.NumberFormat(undefined, {
    maximumFractionDigits: 2,
  }).format(value)
}

export function ChartPart({
  part,
  isStreaming,
}: {
  part: ChartToolPart | StockChartToolPart
  isStreaming: boolean
}) {
  if (part.state === "output-error") {
    return (
      <TraceLine status="error">
        <TraceIcon>
          <StatusIcon status="error" icon={Table2Icon} />
        </TraceIcon>
        <TraceTitle>Chart failed: {part.errorText}</TraceTitle>
      </TraceLine>
    )
  }

  if (part.state !== "output-available") {
    return (
      <TraceLine status={isStreaming ? "running" : "pending"}>
        <TraceIcon>
          <StatusIcon
            status={isStreaming ? "running" : undefined}
            icon={Table2Icon}
          />
        </TraceIcon>
        <TraceTitle>{isStreaming ? "Preparing chart" : "Chart"}</TraceTitle>
      </TraceLine>
    )
  }

  const isStockChart = part.type === "tool-stock_chart"
  const chart = isStockChart ? part.output.chart : part.output
  const { title, summary, chartType, categories, series } = chart
  const values = series.flatMap(({ values }) => values)
  const dataMinimum = Math.min(...values)
  const dataMaximum = Math.max(...values)
  const stockPadding = Math.max((dataMaximum - dataMinimum) * 0.05, 0.01)
  const minimum = isStockChart
    ? dataMinimum - stockPadding
    : Math.min(0, dataMinimum)
  const maximum = isStockChart
    ? dataMaximum + stockPadding
    : Math.max(0, dataMaximum)
  const range = maximum - minimum || 1
  const y = (value: number) =>
    PLOT.bottom - ((value - minimum) / range) * (PLOT.bottom - PLOT.top)
  const tickValues = Array.from(
    { length: 5 },
    (_, index) => minimum + (range * index) / 4
  )
  const categoryX = (index: number) =>
    chartType === "line"
      ? PLOT.left +
        (index / Math.max(1, categories.length - 1)) * (PLOT.right - PLOT.left)
      : PLOT.left +
        ((index + 0.5) / categories.length) * (PLOT.right - PLOT.left)
  const slotWidth = (PLOT.right - PLOT.left) / categories.length
  const barWidth = (slotWidth * 0.72) / series.length
  const zeroY = isStockChart ? PLOT.bottom : y(0)

  return (
    <section className="w-full min-w-0 space-y-3 rounded-xl border bg-card p-4">
      <header className="space-y-1">
        <h3 className="text-sm font-semibold">{title}</h3>
        {summary && (
          <p className="text-sm leading-relaxed text-muted-foreground">
            {summary}
          </p>
        )}
      </header>

      {isStockChart && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span>
            {part.output.symbol} · {part.output.period} · As of{" "}
            {part.output.asOf}
          </span>
          {safeHttpUrl(part.output.quoteSource) && (
            <a
              href={part.output.quoteSource}
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-2 hover:text-foreground"
            >
              Historical price source
            </a>
          )}
        </div>
      )}

      <div className="flex flex-wrap gap-x-4 gap-y-2" aria-label="Chart legend">
        {series.map((item, index) => (
          <span
            key={item.name}
            className="inline-flex items-center gap-2 text-xs text-muted-foreground"
          >
            <span
              aria-hidden="true"
              className="size-2.5 rounded-sm"
              style={{ backgroundColor: CHART_COLORS[index] }}
            />
            {item.name}
          </span>
        ))}
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
          role="img"
          aria-label={`${chartType === "bar" ? "Bar" : "Line"} chart: ${title}`}
          className="h-auto w-full min-w-[30rem]"
        >
          <title>{title}</title>
          {tickValues.map((value, index) => {
            const tickY = y(value)
            return (
              <g key={index}>
                <line
                  x1={PLOT.left}
                  x2={PLOT.right}
                  y1={tickY}
                  y2={tickY}
                  stroke="var(--border)"
                  strokeDasharray={
                    index === 0 || index === 4 ? undefined : "3 5"
                  }
                />
                <text
                  x={PLOT.left - 8}
                  y={tickY + 3}
                  textAnchor="end"
                  fill="var(--color-muted-foreground)"
                  fontSize="10"
                >
                  {formatValue(value)}
                </text>
              </g>
            )
          })}
          {!isStockChart && (
            <line
              x1={PLOT.left}
              x2={PLOT.right}
              y1={zeroY}
              y2={zeroY}
              stroke="var(--color-muted-foreground)"
              strokeOpacity="0.55"
            />
          )}
          {chartType === "bar"
            ? series.map((item, seriesIndex) =>
                item.values.map((value, categoryIndex) => {
                  const centerX = categoryX(categoryIndex)
                  const x =
                    centerX -
                    (series.length * barWidth) / 2 +
                    seriesIndex * barWidth
                  const valueY = y(value)
                  return (
                    <rect
                      key={`${item.name}-${categoryIndex}`}
                      x={x}
                      y={Math.min(valueY, zeroY)}
                      width={barWidth * 0.88}
                      height={Math.max(1, Math.abs(zeroY - valueY))}
                      rx="2"
                      fill={CHART_COLORS[seriesIndex]}
                    >
                      <title>
                        {item.name}, {categories[categoryIndex]}:{" "}
                        {formatExactValue(value)}
                      </title>
                    </rect>
                  )
                })
              )
            : series.map((item, seriesIndex) => {
                const points = item.values.map((value, index) => ({
                  x: categoryX(index),
                  y: y(value),
                  value,
                  category: categories[index],
                }))
                return (
                  <g key={item.name}>
                    <polyline
                      points={points
                        .map(({ x, y: pointY }) => `${x},${pointY}`)
                        .join(" ")}
                      fill="none"
                      stroke={CHART_COLORS[seriesIndex]}
                      strokeWidth="2.5"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                    />
                    {points.map((point) => (
                      <circle
                        key={`${point.category}-${item.name}`}
                        cx={point.x}
                        cy={point.y}
                        r="4"
                        fill="var(--color-background)"
                        stroke={CHART_COLORS[seriesIndex]}
                        strokeWidth="2"
                      >
                        <title>
                          {item.name}, {point.category}:{" "}
                          {formatExactValue(point.value)}
                        </title>
                      </circle>
                    ))}
                  </g>
                )
              })}
          {categories.map((category, index) => (
            <text
              key={`${category}-${index}`}
              x={categoryX(index)}
              y={PLOT.bottom + 20}
              textAnchor={
                chartType === "line" && index === categories.length - 1
                  ? "end"
                  : chartType === "line" && index === 0
                    ? "start"
                    : "middle"
              }
              fill="var(--color-muted-foreground)"
              fontSize="10"
            >
              {category.length > 14 ? `${category.slice(0, 12)}…` : category}
            </text>
          ))}
        </svg>
      </div>

      <details className="group border-t pt-2">
        <summary className="cursor-pointer text-xs font-medium text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring">
          View data table
        </summary>
        <div className="mt-2 max-w-full overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b">
                <th scope="col" className="py-2 pr-4 font-medium">
                  Category
                </th>
                {series.map((item) => (
                  <th
                    key={item.name}
                    scope="col"
                    className="px-3 py-2 text-right font-medium"
                  >
                    {item.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {categories.map((category, categoryIndex) => (
                <tr
                  key={`${category}-${categoryIndex}`}
                  className="border-b last:border-0"
                >
                  <th scope="row" className="py-2 pr-4 font-normal">
                    {category}
                  </th>
                  {series.map((item) => (
                    <td key={item.name} className="px-3 py-2 text-right">
                      {formatExactValue(item.values[categoryIndex] ?? 0)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>

      {isStockChart && (
        <div className="space-y-3 border-t pt-3">
          {part.output.marketContext && (
            <p className="text-sm leading-relaxed text-muted-foreground">
              {part.output.marketContext}
            </p>
          )}
          {part.output.marketNews.length > 0 && (
            <details>
              <summary className="cursor-pointer text-xs font-medium text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring">
                Tavily finance coverage ({part.output.marketNews.length})
              </summary>
              <ul className="mt-2 space-y-2">
                {part.output.marketNews.map((article, index) => {
                  const url = safeHttpUrl(article.url)
                  return (
                    <li
                      key={`${article.url}-${index}`}
                      className="space-y-1 text-xs"
                    >
                      {url ? (
                        <a
                          href={url}
                          target="_blank"
                          rel="noreferrer"
                          className="font-medium underline underline-offset-2 hover:text-foreground"
                        >
                          {article.title || article.url}
                        </a>
                      ) : (
                        <p className="font-medium">{article.title}</p>
                      )}
                      {article.publishedDate && (
                        <p className="text-muted-foreground">
                          {article.publishedDate}
                        </p>
                      )}
                      {article.content && (
                        <p className="line-clamp-3 leading-relaxed text-muted-foreground">
                          {article.content}
                        </p>
                      )}
                    </li>
                  )
                })}
              </ul>
            </details>
          )}
        </div>
      )}
    </section>
  )
}
