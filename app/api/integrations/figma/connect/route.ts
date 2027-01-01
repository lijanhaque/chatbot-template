import { NextResponse } from "next/server"

import {
  createFigmaConnectState,
  figmaStateCookieName,
  figmaStateMaxAgeSeconds,
  getFigmaOAuthConfig,
  startFigmaAuthorization,
} from "@/lib/integrations/mcp/figma-mcp"
import { getSession } from "@/lib/auth/session"

export const runtime = "nodejs"

export async function GET(request: Request) {
  const session = await getSession(request.headers)
  if (!session) {
    return NextResponse.redirect(new URL("/login", request.url))
  }

  const config = getFigmaOAuthConfig(request.url)
  if (!config) {
    return NextResponse.redirect(
      new URL(
        "/?integration=figma&integrationError=not_configured",
        request.url
      )
    )
  }

  try {
    const state = createFigmaConnectState(session.user.id, config.secret)
    const authorizationUrl = await startFigmaAuthorization(
      session.user.id,
      request.url
    )
    const response = NextResponse.redirect(
      authorizationUrl ??
        new URL("/?integration=figma&integration=connected", config.appUrl)
    )
    if (authorizationUrl) {
      response.cookies.set(figmaStateCookieName, state, {
        httpOnly: true,
        secure: config.appUrl.protocol === "https:",
        sameSite: "lax",
        path: "/api/integrations/figma",
        maxAge: figmaStateMaxAgeSeconds,
      })
    }
    return response
  } catch (error) {
    console.error("Unable to start Figma MCP OAuth.", error)
    return NextResponse.redirect(
      new URL(
        "/?integration=figma&integrationError=connection_failed",
        config.appUrl
      )
    )
  }
}
