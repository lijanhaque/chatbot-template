import { cookies } from "next/headers"
import { NextResponse } from "next/server"

import {
  exchangeGoogleMcpAuthorizationCode,
  getGoogleMcpOAuthConfig,
  getGoogleMcpProfile,
  googleMcpStateCookieName,
  saveGoogleMcpConnection,
  verifyGoogleMcpConnectState,
} from "@/lib/integrations/mcp/google-mcp"
import { getSession } from "@/lib/auth/session"

export const runtime = "nodejs"

export async function GET(request: Request) {
  const url = new URL(request.url)
  const cookieStore = await cookies()
  const cookieState = cookieStore.get(googleMcpStateCookieName)?.value
  const config = getGoogleMcpOAuthConfig()
  const session = await getSession(request.headers)

  if (!session) return callbackRedirect("not_signed_in")
  if (!config) return callbackRedirect("not_configured")
  if (
    !verifyGoogleMcpConnectState(
      url.searchParams.get("state"),
      cookieState,
      session.user.id,
      config.secret
    )
  ) {
    return callbackRedirect("invalid_state")
  }
  if (url.searchParams.has("error")) {
    return callbackRedirect("authorization_cancelled")
  }

  const code = url.searchParams.get("code")
  if (!code || code.length > 4096) {
    return callbackRedirect("missing_code")
  }

  try {
    const tokens = await exchangeGoogleMcpAuthorizationCode(config, code)
    const profile = await getGoogleMcpProfile(tokens.accessToken)
    await saveGoogleMcpConnection(
      session.user.id,
      profile.email,
      tokens.refreshToken
    )
  } catch (error) {
    console.error("Unable to complete Google Workspace MCP OAuth.", error)
    return callbackRedirect("connection_failed")
  }

  return callbackRedirect("connected")
}

function callbackRedirect(result: string) {
  const appUrl = process.env.BETTER_AUTH_URL
  let baseUrl: URL
  try {
    if (!appUrl) throw new Error("Missing application URL.")
    baseUrl = new URL(appUrl)
    if (
      baseUrl.protocol !== "https:" &&
      !(
        baseUrl.protocol === "http:" &&
        ["localhost", "127.0.0.1"].includes(baseUrl.hostname)
      )
    ) {
      throw new Error("Invalid application URL.")
    }
  } catch {
    const response = NextResponse.json(
      { error: "Google Workspace MCP OAuth is not configured." },
      { status: 503 }
    )
    clearStateCookie(response)
    return response
  }

  const redirectUrl = new URL("/", baseUrl)
  redirectUrl.searchParams.set("integration", "google-mcp")
  if (result !== "connected") {
    redirectUrl.searchParams.set("integrationError", result)
  }
  const response = NextResponse.redirect(redirectUrl)
  clearStateCookie(response)
  return response
}

function clearStateCookie(response: NextResponse) {
  response.cookies.set(googleMcpStateCookieName, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/integrations/google-mcp",
    maxAge: 0,
  })
}
