import { z } from "zod"

import {
  getGoogleMcpConnectionStatus,
  getGoogleMcpOAuthConfig,
  revokeGoogleMcpConnection,
} from "@/lib/integrations/mcp/google-mcp"
import { getSession } from "@/lib/auth/session"

export async function GET(request: Request) {
  const session = await getSession(request.headers)
  if (!session) {
    return Response.json({ error: "Authentication required." }, { status: 401 })
  }

  return Response.json({
    configured: Boolean(getGoogleMcpOAuthConfig()),
    connection: await getGoogleMcpConnectionStatus(session.user.id),
  })
}

export async function DELETE(request: Request) {
  const session = await getSession(request.headers)
  if (!session) {
    return Response.json({ error: "Authentication required." }, { status: 401 })
  }

  const origin = request.headers.get("origin")
  let configuredOrigin: string | null = null
  try {
    configuredOrigin = new URL(process.env.BETTER_AUTH_URL ?? "").origin
  } catch {
    configuredOrigin = null
  }
  const requestOrigin = new URL(request.url).origin
  if (!origin || (origin !== requestOrigin && origin !== configuredOrigin)) {
    return Response.json({ error: "Invalid request origin." }, { status: 403 })
  }

  const body: unknown = await request.json().catch(() => null)
  const parsedBody = z.object({ disconnect: z.literal(true) }).safeParse(body)
  if (!parsedBody.success) {
    return Response.json(
      { error: "Invalid disconnect request." },
      { status: 400 }
    )
  }

  try {
    const result = await revokeGoogleMcpConnection(session.user.id)
    if (!result.revoked) {
      console.error(
        "Google Workspace MCP was disconnected locally, but remote revocation failed.",
        result.error
      )
    }
    return Response.json({ disconnected: true, revoked: result.revoked })
  } catch (error) {
    console.error("Unable to revoke Google Workspace MCP authorization.", error)
    return Response.json(
      { error: "Unable to disconnect Google Workspace." },
      { status: 502 }
    )
  }
}
