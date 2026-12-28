import { beforeEach, describe, expect, it, vi } from "vitest"

const { parseOfficeMock } = vi.hoisted(() => ({
  parseOfficeMock: vi.fn(),
}))

vi.mock("server-only", () => ({}))
vi.mock("officeparser", () => ({
  parseOffice: parseOfficeMock,
}))

import { extractProjectSourceText } from "./project-source-extraction"

describe("extractProjectSourceText", () => {
  beforeEach(() => {
    parseOfficeMock.mockReset()
  })

  it("retries textless PDFs with OCR and returns recognized text", async () => {
    const textConversion = vi.fn().mockResolvedValue({ value: "" })
    const ocrConversion = vi.fn().mockResolvedValue({ value: "Recognized scan text" })
    parseOfficeMock
      .mockResolvedValueOnce({ to: textConversion })
      .mockResolvedValueOnce({ to: ocrConversion })

    const result = await extractProjectSourceText(
      new File(["pdf bytes"], "scan.pdf", { type: "application/pdf" }),
      "pdf"
    )

    expect(result).toBe("Recognized scan text")
    expect(parseOfficeMock).toHaveBeenCalledTimes(2)
    expect(parseOfficeMock.mock.calls.map(([, config]) => config)).toEqual([
      {
        fileType: "pdf",
        extractAttachments: false,
        ocr: false,
        includeRawContent: false,
      },
      {
        fileType: "pdf",
        extractAttachments: true,
        ocr: true,
        includeRawContent: false,
      },
    ])
    expect(textConversion).toHaveBeenCalledWith("text", { includeImages: false })
    expect(ocrConversion).toHaveBeenCalledWith("text", {
      includeImages: "ocr-text-only",
    })
  })
})
