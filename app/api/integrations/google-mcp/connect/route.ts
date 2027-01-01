import { NextResponse } from "next/server"

import {
  createGoogleMcpConnectState,
  getGoogleMcpAuthorizationUrl,
  getGoogleMcpOAuthConfig,
  googleMcpStateCookieName,
  googleMcpStateMaxAgeSeconds,
} from "@/lib/integrations/mcp/google-mcp"
import { getSession } from "@/lib/auth/session"

export const runtime = "nodejs"

export async function GET(request: Request) {
  const session = await getSession(request.headers)
  if (!session) {
    return NextResponse.redirect(new URL("/login", request.url))
  }

  const config = getGoogleMcpOAuthConfig()
  if (!config) {
    return NextResponse.redirect(
      new URL(
        "/?integration=google-mcp&integrationError=not_configured",
        request.url
      )
    )
  }

  const state = createGoogleMcpConnectState(session.user.id, config.secret)
  const response = NextResponse.redirect(
    getGoogleMcpAuthorizationUrl(config, state)
  )
  response.cookies.set(googleMcpStateCookieName, state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/integrations/google-mcp",
    maxAge: googleMcpStateMaxAgeSeconds,
  })
  return response
}
