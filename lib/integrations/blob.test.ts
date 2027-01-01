import { afterEach, describe, expect, it, vi } from "vitest"

import { put } from "@vercel/blob"
import { isOwnedBlobPathname, putUserFile } from "./blob"

vi.mock("@vercel/blob", () => ({
  get: vi.fn(),
  put: vi.fn(),
}))

const storedBlob = {
  url: "https://blob.example/file",
  downloadUrl: "https://blob.example/file?download=1",
  pathname: "user-1/generated/report.txt",
  contentType: "text/plain",
  contentDisposition: "attachment",
  etag: "etag",
}

afterEach(() => {
  vi.clearAllMocks()
})

describe("putUserFile", () => {
  it("stores user files privately", async () => {
    vi.mocked(put).mockResolvedValue(storedBlob)

    const file = new File(["report"], "report.txt", { type: "text/plain" })
    const result = await putUserFile(
      "user-1",
      "generated/report.txt",
      file,
      "text/plain"
    )

    expect(result).toEqual({ blob: storedBlob, access: "private" })
    expect(put).toHaveBeenCalledWith(
      "user-1/generated/report.txt",
      file,
      {
        access: "private",
        contentType: "text/plain",
        addRandomSuffix: true,
      }
    )
  })
})

describe("isOwnedBlobPathname", () => {
  it("accepts only non-traversing paths under the matching user ID", () => {
    expect(isOwnedBlobPathname("user-1/projects/source.pdf", "user-1")).toBe(
      true
    )
    expect(isOwnedBlobPathname("user-2/projects/source.pdf", "user-1")).toBe(
      false
    )
    expect(isOwnedBlobPathname("user-1/../user-2/source.pdf", "user-1")).toBe(
      false
    )
    expect(isOwnedBlobPathname("user-1//source.pdf", "user-1")).toBe(false)
  })
})
