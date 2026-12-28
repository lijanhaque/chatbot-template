import { describe, expect, it } from "vitest"

import { createResponseNormalizingFetch } from "./mcp-fetch"

describe("MCP fetch response normalization", () => {
  it("returns a native Response while preserving OAuth error status and body", async () => {
    const fetch = createResponseNormalizingFetch(async () => ({
      body: new Response(
        JSON.stringify({
          error: "unauthorized_client",
          error_description: "The client is not approved.",
        })
      ).body,
      status: 401,
      statusText: "Unauthorized",
      headers: new Headers({ "content-type": "application/json" }),
    }))

    const response = await fetch("https://mcp.figma.com/mcp")

    expect(response).toBeInstanceOf(Response)
    expect(response.status).toBe(401)
    expect(await response.json()).toEqual({
      error: "unauthorized_client",
      error_description: "The client is not approved.",
    })
  })
})
