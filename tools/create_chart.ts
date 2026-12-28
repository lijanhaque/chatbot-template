import { tool } from "ai"
import { z } from "zod"

export const createChartSchema = z
  .object({
    title: z.string().min(1).max(120),
    summary: z.string().max(300).optional(),
    chartType: z.enum(["bar", "line"]),
    categories: z.array(z.string().min(1).max(80)).min(2).max(12),
    series: z
      .array(
        z.object({
          name: z.string().min(1).max(80),
          values: z
            .array(
              z.number().finite().min(-1_000_000_000_000).max(1_000_000_000_000)
            )
            .min(2)
            .max(12),
        })
      )
      .min(1)
      .max(4),
  })
  .superRefine((chart, context) => {
    const seriesNames = new Set<string>()
    chart.series.forEach((series, index) => {
      if (seriesNames.has(series.name)) {
        context.addIssue({
          code: "custom",
          message: "Series names must be unique.",
          path: ["series", index, "name"],
        })
      }
      seriesNames.add(series.name)

      if (series.values.length !== chart.categories.length) {
        context.addIssue({
          code: "custom",
          message: "Each series must have one value for every category.",
          path: ["series", index, "values"],
        })
      }
    })
  })

export const createChart = tool({
  description:
    "Render an accessible bar or line chart from numeric values in the conversation or project sources. Use only values supported by the evidence; do not estimate missing values. Provide at least two categories, one to four named series, and one value per category.",
  inputSchema: createChartSchema,
  outputSchema: createChartSchema,
  execute: async (chart) => chart,
})
