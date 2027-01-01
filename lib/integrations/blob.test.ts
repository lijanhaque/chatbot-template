import { afterEach, describe, expect, it, vi } from "vitest"

import { del, put } from "@vercel/blob"
import {
  deleteBlob,
  hasBlobCredentials,
  isOwnedBlobPathname,
  putUserFile,
} from "./blob"

vi.mock("@vercel/blob", () => ({
  del: vi.fn(),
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
  vi.unstubAllEnvs()
})

describe("putUserFile", () => {
  it("stores user files privately with the local read-write token", async () => {
    vi.stubEnv("VERCEL_ENV", "development")
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "test-read-write-token")
    vi.stubEnv("VERCEL_OIDC_TOKEN", "test-development-oidc-token")
    vi.stubEnv("BLOB_STORE_ID", "test-store")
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
        token: "test-read-write-token",
      }
    )
  })

  it("uses the connected store OIDC credentials on Vercel deployments", async () => {
    vi.stubEnv("VERCEL_ENV", "production")
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "stale-read-write-token")
    vi.stubEnv("VERCEL_OIDC_TOKEN", "test-production-oidc-token")
    vi.stubEnv("BLOB_STORE_ID", "private-store")
    vi.mocked(put).mockResolvedValue(storedBlob)

    await putUserFile(
      "user-1",
      "report.txt",
      new File(["report"], "report.txt", { type: "text/plain" }),
      "text/plain"
    )

    expect(put).toHaveBeenCalledWith(
      "user-1/report.txt",
      expect.any(File),
      {
        access: "private",
        contentType: "text/plain",
        addRandomSuffix: true,
      }
    )
  })
})

describe("deleteBlob", () => {
  it("uses the configured read-write token for local development", async () => {
    vi.stubEnv("VERCEL_ENV", "development")
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "test-read-write-token")
    vi.stubEnv("VERCEL_OIDC_TOKEN", "test-development-oidc-token")
    vi.stubEnv("BLOB_STORE_ID", "test-store")

    await deleteBlob("user-1/source.txt")

    expect(del).toHaveBeenCalledWith("user-1/source.txt", {
      token: "test-read-write-token",
    })
  })

  it("allows Vercel to authenticate Blob requests with deployment OIDC", async () => {
    vi.stubEnv("VERCEL_ENV", "production")
    vi.stubEnv("VERCEL_OIDC_TOKEN", "test-production-oidc-token")
    vi.stubEnv("BLOB_STORE_ID", "private-store")

    await deleteBlob("user-1/source.txt")

    expect(del).toHaveBeenCalledWith("user-1/source.txt", {})
  })
})

describe("hasBlobCredentials", () => {
  it("accepts connected-store OIDC credentials without a static token", () => {
    vi.stubEnv("VERCEL_OIDC_TOKEN", "test-production-oidc-token")
    vi.stubEnv("BLOB_STORE_ID", "private-store")

    expect(hasBlobCredentials()).toBe(true)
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
