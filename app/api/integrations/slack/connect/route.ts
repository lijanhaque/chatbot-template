import { NextResponse } from "next/server"

import {
  createSlackConnectState,
  getSlackOAuthConfig,
  slackStateCookieName,
  slackStateMaxAgeSeconds,
  startSlackAuthorization,
} from "@/lib/integrations/mcp/slack-mcp"
import { getSession } from "@/lib/auth/session"

export const runtime = "nodejs"

export async function GET(request: Request) {
  const session = await getSession(request.headers)
  if (!session) {
    return NextResponse.redirect(new URL("/login", request.url))
  }

  const config = getSlackOAuthConfig(request.url)
  if (!config) {
    return NextResponse.redirect(
      new URL(
        "/?integration=slack&integrationError=not_configured",
        request.url
      )
    )
  }

  try {
    const state = createSlackConnectState(session.user.id, config.secret)
    const authorizationUrl = await startSlackAuthorization(
      session.user.id,
      request.url
    )
    const response = NextResponse.redirect(
      authorizationUrl ??
        new URL("/?integration=slack&integration=connected", config.appUrl)
    )
    if (authorizationUrl) {
      response.cookies.set(slackStateCookieName, state, {
        httpOnly: true,
        secure: config.appUrl.protocol === "https:",
        sameSite: "lax",
        path: "/api/integrations/slack",
        maxAge: slackStateMaxAgeSeconds,
      })
    }
    return response
  } catch (error) {
    console.error("Unable to start Slack MCP OAuth.", error)
    return NextResponse.redirect(
      new URL(
        "/?integration=slack&integrationError=connection_failed",
        config.appUrl
      )
    )
  }
}
