import { cookies } from "next/headers"
import { NextResponse } from "next/server"

import {
  finishFigmaAuthorization,
  figmaStateCookieName,
  getFigmaOAuthConfig,
  verifyFigmaConnectState,
} from "@/lib/integrations/mcp/figma-mcp"
import { getSession } from "@/lib/auth/session"

export const runtime = "nodejs"

export async function GET(request: Request) {
  const url = new URL(request.url)
  const cookieStore = await cookies()
  const cookieState = cookieStore.get(figmaStateCookieName)?.value
  const config = getFigmaOAuthConfig(request.url)
  const session = await getSession(request.headers)

  if (!session) return callbackRedirect("not_signed_in", config?.appUrl)
  if (!config) return callbackRedirect("not_configured")
  if (
    !verifyFigmaConnectState(
      url.searchParams.get("state"),
      cookieState,
      session.user.id,
      config.secret
    )
  ) {
    return callbackRedirect("invalid_state", config.appUrl)
  }
  if (url.searchParams.has("error")) {
    return callbackRedirect("authorization_cancelled", config.appUrl)
  }

  const code = url.searchParams.get("code")
  const state = url.searchParams.get("state")
  const issuer = url.searchParams.get("iss") ?? undefined
  if (!code || code.length > 4096 || !state || state.length > 2048) {
    return callbackRedirect("missing_code", config.appUrl)
  }
  if (issuer && issuer.length > 2048) {
    return callbackRedirect("connection_failed", config.appUrl)
  }

  try {
    const result = await finishFigmaAuthorization(
      session.user.id,
      code,
      state,
      issuer,
      request.url
    )
    if (result !== "AUTHORIZED") {
      throw new Error("Figma authorization did not complete.")
    }
  } catch (error) {
    console.error("Unable to complete Figma MCP OAuth.", error)
    return callbackRedirect("connection_failed", config.appUrl)
  }

  return callbackRedirect("connected", config.appUrl)
}

function callbackRedirect(result: string, appUrl?: URL) {
  if (!appUrl) {
    const response = NextResponse.json(
      { error: "Figma MCP OAuth is not configured." },
      { status: 503 }
    )
    clearStateCookie(response)
    return response
  }

  const redirectUrl = new URL("/", appUrl)
  redirectUrl.searchParams.set("integration", "figma")
  if (result !== "connected") {
    redirectUrl.searchParams.set("integrationError", result)
  }
  const response = NextResponse.redirect(redirectUrl)
  clearStateCookie(response)
  return response
}

function clearStateCookie(response: NextResponse) {
  response.cookies.set(figmaStateCookieName, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/integrations/figma",
    maxAge: 0,
  })
}
