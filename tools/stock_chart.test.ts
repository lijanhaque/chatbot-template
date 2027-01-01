import { describe, expect, it } from "vitest"

import { sampleValues, StockChartInputSchema } from "./stock_chart"

describe("StockChartInputSchema", () => {
  it("normalizes symbols and defaults to a one-year chart", () => {
    expect(StockChartInputSchema.parse({ symbol: "aapl" })).toEqual({
      symbol: "AAPL",
      period: "1y",
    })
  })

  it("rejects malformed symbols and unsupported periods", () => {
    expect(
      StockChartInputSchema.safeParse({ symbol: "https://example.com" })
        .success
    ).toBe(false)
    expect(
      StockChartInputSchema.safeParse({ symbol: "AAPL", period: "20y" })
        .success
    ).toBe(false)
  })
})

describe("sampleValues", () => {
  it("caps the chart while keeping its first and last values", () => {
    const values = Array.from({ length: 50 }, (_, index) => index)
    const sampled = sampleValues(values)

    expect(sampled).toHaveLength(12)
    expect(sampled[0]).toBe(0)
    expect(sampled.at(-1)).toBe(49)
  })

  it("keeps short series unchanged", () => {
    expect(sampleValues([10, 20])).toEqual([10, 20])
  })
})
