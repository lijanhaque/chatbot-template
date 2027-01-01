import "server-only"

import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto"
import { and, eq } from "drizzle-orm"
import { createGuardedFetch } from "guarded-fetch"
import {
  createMCPClient,
  ElicitationRequestSchema,
  type MCPClient,
} from "@ai-sdk/mcp"

import { db } from "@/db"
import { googleMcpConnections } from "@/db/schema"
import { respondToGoogleApprovalForm } from "@/lib/integrations/mcp/google-mcp-policy"

export const googleMcpStateCookieName = "google_mcp_connect_state"
export const googleMcpStateMaxAgeSeconds = 600
export const gmailMcpUrl = "https://gmailmcp.googleapis.com/mcp/v1"
export const googleDriveMcpUrl = "https://drivemcp.googleapis.com/mcp/v1"

type GoogleMcpOAuthConfig = {
  clientId: string
  clientSecret: string
  redirectUri: string
  secret: string
}

export function getGoogleMcpOAuthConfig(): GoogleMcpOAuthConfig | null {
  const clientId = process.env.GOOGLE_MCP_CLIENT_ID?.trim()
  const clientSecret = process.env.GOOGLE_MCP_CLIENT_SECRET?.trim()
  const secret = process.env.BETTER_AUTH_SECRET
  const appUrl = process.env.BETTER_AUTH_URL
  if (!clientId || !clientSecret || !secret || !appUrl) return null

  try {
    const url = new URL(appUrl)
    if (
      url.protocol !== "https:" &&
      !(
        url.protocol === "http:" &&
        ["localhost", "127.0.0.1"].includes(url.hostname)
      )
    ) {
      return null
    }

    return {
      clientId,
      clientSecret,
      redirectUri: new URL(
        "/api/integrations/google-mcp/callback",
        url
      ).toString(),
      secret,
    }
  } catch {
    return null
  }
}

export function createGoogleMcpConnectState(userId: string, secret: string) {
  const payload = Buffer.from(
    JSON.stringify({
      userId,
      expiresAt: Math.floor(Date.now() / 1000) + googleMcpStateMaxAgeSeconds,
      nonce: randomBytes(32).toString("base64url"),
    })
  ).toString("base64url")
  const signature = createHmac("sha256", secret)
    .update(payload)
    .digest("base64url")
  return `${payload}.${signature}`
}

export function verifyGoogleMcpConnectState(
  state: string | null,
  cookieState: string | undefined,
  userId: string,
  secret: string
) {
  if (
    !state ||
    !cookieState ||
    state.length > 2048 ||
    cookieState.length > 2048 ||
    !safeEqual(state, cookieState)
  ) {
    return false
  }

  const [payload, signature, extra] = state.split(".")
  if (!payload || !signature || extra) return false
  const expectedSignature = createHmac("sha256", secret)
    .update(payload)
    .digest("base64url")
  if (!safeEqual(signature, expectedSignature)) return false

  try {
    const data: unknown = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    )
    if (!isRecord(data)) return false
    const now = Math.floor(Date.now() / 1000)
    return (
      data.userId === userId &&
      typeof data.expiresAt === "number" &&
      data.expiresAt > now &&
      data.expiresAt <= now + googleMcpStateMaxAgeSeconds &&
      typeof data.nonce === "string" &&
      data.nonce.length >= 32
    )
  } catch {
    return false
  }
}

export function getGoogleMcpAuthorizationUrl(
  config: GoogleMcpOAuthConfig,
  state: string
) {
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth")
  url.search = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    response_type: "code",
    scope: [
      "openid",
      "email",
      "profile",
      "https://www.googleapis.com/auth/gmail.readonly",
      "https://www.googleapis.com/auth/gmail.compose",
      "https://www.googleapis.com/auth/gmail.modify",
      "https://www.googleapis.com/auth/gmail.settings.basic",
      "https://www.googleapis.com/auth/drive.readonly",
      "https://www.googleapis.com/auth/drive.file",
    ].join(" "),
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: "true",
    state,
  }).toString()
  return url
}

export async function exchangeGoogleMcpAuthorizationCode(
  config: GoogleMcpOAuthConfig,
  code: string
) {
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: config.clientId,
      client_secret: config.clientSecret,
      redirect_uri: config.redirectUri,
      grant_type: "authorization_code",
    }),
    cache: "no-store",
  })
  const result: unknown = await response.json().catch(() => null)
  if (
    !response.ok ||
    !isRecord(result) ||
    typeof result.access_token !== "string" ||
    typeof result.token_type !== "string" ||
    (result.refresh_token !== undefined &&
      typeof result.refresh_token !== "string")
  ) {
    throw new Error("Google could not complete the MCP authorization.")
  }

  return {
    accessToken: result.access_token,
    refreshToken:
      typeof result.refresh_token === "string" ? result.refresh_token : null,
  }
}

export async function getGoogleMcpProfile(accessToken: string) {
  const response = await fetch(
    "https://openidconnect.googleapis.com/v1/userinfo",
    {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    }
  )
  const result: unknown = await response.json().catch(() => null)
  if (
    !response.ok ||
    !isRecord(result) ||
    typeof result.email !== "string" ||
    result.email_verified !== true
  ) {
    throw new Error("Google did not return a verified account email.")
  }
  return { email: result.email }
}

export function encryptGoogleMcpRefreshToken(token: string, secret: string) {
  const iv = randomBytes(12)
  const cipher = createCipheriv(
    "aes-256-gcm",
    createHash("sha256").update(secret).digest(),
    iv
  )
  const ciphertext = Buffer.concat([
    cipher.update(token, "utf8"),
    cipher.final(),
  ])
  return [
    "v1",
    iv.toString("base64url"),
    cipher.getAuthTag().toString("base64url"),
    ciphertext.toString("base64url"),
  ].join(".")
}

function decryptGoogleMcpRefreshToken(value: string, secret: string) {
  const [version, encodedIv, encodedTag, encodedCiphertext, extra] =
    value.split(".")
  if (
    version !== "v1" ||
    !encodedIv ||
    !encodedTag ||
    !encodedCiphertext ||
    extra
  ) {
    throw new Error("Stored Google MCP connection data is invalid.")
  }

  try {
    const decipher = createDecipheriv(
      "aes-256-gcm",
      createHash("sha256").update(secret).digest(),
      Buffer.from(encodedIv, "base64url")
    )
    decipher.setAuthTag(Buffer.from(encodedTag, "base64url"))
    return Buffer.concat([
      decipher.update(Buffer.from(encodedCiphertext, "base64url")),
      decipher.final(),
    ]).toString("utf8")
  } catch {
    throw new Error(
      "Unable to decrypt the stored Google MCP connection. Check BETTER_AUTH_SECRET."
    )
  }
}

export async function getGoogleMcpConnection(userId: string) {
  const [connection] = await db
    .select({
      email: googleMcpConnections.email,
      encryptedRefreshToken: googleMcpConnections.encryptedRefreshToken,
      connectedAt: googleMcpConnections.connectedAt,
    })
    .from(googleMcpConnections)
    .where(eq(googleMcpConnections.userId, userId))
    .limit(1)
  return connection ?? null
}

export async function getGoogleMcpConnectionStatus(userId: string) {
  const connection = await getGoogleMcpConnection(userId)
  return connection
    ? { email: connection.email, connectedAt: connection.connectedAt }
    : null
}

export async function saveGoogleMcpConnection(
  userId: string,
  email: string,
  refreshToken: string | null
) {
  const config = getGoogleMcpOAuthConfig()
  if (!config) throw new Error("Google Workspace MCP OAuth is not configured.")

  const previous = await getGoogleMcpConnection(userId)
  const token =
    refreshToken ??
    (previous
      ? decryptGoogleMcpRefreshToken(
          previous.encryptedRefreshToken,
          config.secret
        )
      : null)
  if (!token) throw new Error("Google did not return a refresh token.")

  await db
    .insert(googleMcpConnections)
    .values({
      userId,
      email,
      encryptedRefreshToken: encryptGoogleMcpRefreshToken(token, config.secret),
    })
    .onConflictDoUpdate({
      target: googleMcpConnections.userId,
      set: {
        email,
        encryptedRefreshToken: encryptGoogleMcpRefreshToken(
          token,
          config.secret
        ),
        updatedAt: new Date(),
      },
    })
}

export async function getGoogleMcpAccessToken(userId: string) {
  const config = getGoogleMcpOAuthConfig()
  if (!config) throw new Error("Google Workspace MCP OAuth is not configured.")

  const connection = await getGoogleMcpConnection(userId)
  if (!connection) {
    throw new Error("Connect Gmail or Google Drive in Plugins first.")
  }

  const refreshToken = decryptGoogleMcpRefreshToken(
    connection.encryptedRefreshToken,
    config.secret
  )
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: config.clientId,
      client_secret: config.clientSecret,
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    }),
    cache: "no-store",
  })
  const result: unknown = await response.json().catch(() => null)
  if (
    !response.ok ||
    !isRecord(result) ||
    typeof result.access_token !== "string"
  ) {
    if (isRecord(result) && result.error === "invalid_grant") {
      await db
        .delete(googleMcpConnections)
        .where(
          and(
            eq(googleMcpConnections.userId, userId),
            eq(
              googleMcpConnections.encryptedRefreshToken,
              connection.encryptedRefreshToken
            )
          )
        )
    }
    throw new Error(
      "Google Workspace access could not be refreshed. Reconnect Gmail or Drive in Plugins."
    )
  }
  return result.access_token
}

export async function revokeGoogleMcpConnection(userId: string) {
  const connection = await getGoogleMcpConnection(userId)
  if (!connection) return { revoked: true as const }

  let revocationError: unknown
  try {
    const config = getGoogleMcpOAuthConfig()
    if (!config)
      throw new Error("Google Workspace MCP OAuth is not configured.")
    const refreshToken = decryptGoogleMcpRefreshToken(
      connection.encryptedRefreshToken,
      config.secret
    )
    const response = await fetch("https://oauth2.googleapis.com/revoke", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ token: refreshToken }),
      cache: "no-store",
    })
    if (!response.ok && response.status !== 400) {
      throw new Error("Google could not revoke the MCP authorization.")
    }
  } catch (error) {
    revocationError = error
  }

  await db
    .delete(googleMcpConnections)
    .where(
      and(
        eq(googleMcpConnections.userId, userId),
        eq(
          googleMcpConnections.encryptedRefreshToken,
          connection.encryptedRefreshToken
        )
      )
    )

  return revocationError
    ? { revoked: false as const, error: revocationError }
    : { revoked: true as const }
}

export async function createGoogleWorkspaceMcpSession(
  userId: string,
  service: "gmail" | "drive"
) {
  const endpoint = service === "gmail" ? gmailMcpUrl : googleDriveMcpUrl
  const guardedFetch = createGuardedFetch()
  const fetchWithGoogleAuth: typeof fetch = async (input, init) => {
    const headers = new Headers(
      input instanceof Request ? input.headers : undefined
    )
    new Headers(init?.headers).forEach((value, key) => {
      headers.set(key, value)
    })
    headers.set(
      "Authorization",
      `Bearer ${await getGoogleMcpAccessToken(userId)}`
    )
    return guardedFetch(input, {
      ...init,
      headers,
      redirect: "error",
    })
  }

  let client: MCPClient
  try {
    client = await createMCPClient({
      clientName: "chatbot-template",
      capabilities: { elicitation: {} },
      transport: {
        type: "http",
        url: endpoint,
        fetch: fetchWithGoogleAuth,
        redirect: "error",
      },
    })
    client.onElicitationRequest(ElicitationRequestSchema, (request) =>
      respondToGoogleApprovalForm(request.params.requestedSchema)
    )
  } catch (error) {
    await guardedFetch.close()
    throw error
  }

  return {
    client,
    async close() {
      try {
        await client.close()
      } finally {
        await guardedFetch.close()
      }
    },
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

function safeEqual(first: string, second: string) {
  const firstBuffer = Buffer.from(first)
  const secondBuffer = Buffer.from(second)
  return (
    firstBuffer.length === secondBuffer.length &&
    timingSafeEqual(firstBuffer, secondBuffer)
  )
}
