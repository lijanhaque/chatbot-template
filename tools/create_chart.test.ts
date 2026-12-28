import { describe, expect, it } from "vitest"

import { createChartSchema } from "./create_chart"

const chart = {
  title: "Quarterly revenue",
  chartType: "bar",
  categories: ["Q1", "Q2"],
  series: [{ name: "Revenue", values: [12, 18] }],
} as const

describe("createChartSchema", () => {
  it("accepts chart series aligned with their categories", () => {
    expect(createChartSchema.safeParse(chart).success).toBe(true)
  })

  it("rejects chart series with missing category values", () => {
    expect(
      createChartSchema.safeParse({
        ...chart,
        series: [{ name: "Revenue", values: [12] }],
      }).success
    ).toBe(false)
  })
})
