import { describe, expect, it } from "vitest"

import { validateFigmaOAuthAuthorizationServer } from "./figma-mcp-policy"

describe("Figma MCP OAuth origin policy", () => {
  it("accepts Figma's MCP server and discovered authorization server", () => {
    expect(() =>
      validateFigmaOAuthAuthorizationServer(
        "https://mcp.figma.com/mcp",
        "https://api.figma.com"
      )
    ).not.toThrow()
  })

  it("rejects a different MCP server or authorization server", () => {
    expect(() =>
      validateFigmaOAuthAuthorizationServer(
        "https://attacker.example/mcp",
        "https://api.figma.com"
      )
    ).toThrow("Figma returned an unexpected OAuth authorization server.")

    expect(() =>
      validateFigmaOAuthAuthorizationServer(
        "https://mcp.figma.com/mcp",
        "https://attacker.example"
      )
    ).toThrow("Figma returned an unexpected OAuth authorization server.")
  })

  it("rejects credentials embedded in the authorization server URL", () => {
    expect(() =>
      validateFigmaOAuthAuthorizationServer(
        "https://mcp.figma.com/mcp",
        "https://user:password@api.figma.com"
      )
    ).toThrow("Figma returned an unexpected OAuth authorization server.")
  })
})
