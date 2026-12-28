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
  auth,
  createMCPClient,
  type MCPClient,
  type OAuthAuthorizationServerInformation,
  type OAuthClientProvider,
  type OAuthTokens,
} from "@ai-sdk/mcp"

import { db } from "@/db"
import { slackConnections } from "@/db/schema"

export const slackStateCookieName = "slack_connect_state"
export const slackStateMaxAgeSeconds = 600
export const slackMcpUrl = "https://mcp.slack.com/mcp"
const slackAuthorizationServerUrl = "https://mcp.slack.com"

type SlackOAuthConfig = {
  callbackUrl: string
  appUrl: URL
  secret: string
  clientId: string
  clientSecret: string
}

type SlackConnectionPatch = Partial<
  Pick<
    typeof slackConnections.$inferInsert,
    | "encryptedTokens"
    | "tokensFingerprint"
    | "encryptedAuthorizationServerInformation"
    | "encryptedCodeVerifier"
    | "oauthState"
    | "connectedAt"
  >
>

export function getSlackOAuthConfig(
  requestUrl?: string
): SlackOAuthConfig | null {
  const secret = process.env.BETTER_AUTH_SECRET?.trim()
  const clientId = process.env.SLACK_CLIENT_ID?.trim()
  const clientSecret = process.env.SLACK_CLIENT_SECRET?.trim()
  const configuredUrl = process.env.BETTER_AUTH_URL?.trim()
  const appUrlValue = configuredUrl || requestUrl
  if (!secret || !clientId || !clientSecret || !appUrlValue) return null

  try {
    const appUrl = new URL(appUrlValue)
    if (
      appUrl.protocol !== "https:" &&
      !(
        appUrl.protocol === "http:" &&
        (appUrl.hostname === "localhost" || appUrl.hostname === "127.0.0.1")
      )
    ) {
      return null
    }
    if (!configuredUrl && !isTrustedRequestHost(appUrl.hostname)) return null

    return {
      appUrl,
      callbackUrl: new URL(
        "/api/integrations/slack/callback",
        appUrl
      ).toString(),
      secret,
      clientId,
      clientSecret,
    }
  } catch {
    return null
  }
}

function isTrustedRequestHost(hostname: string) {
  return (
    hostname.endsWith(".app.github.dev") ||
    hostname === "chatbot-template-ebon-zeta.vercel.app" ||
    hostname === "chatbot-template-beryl-three.vercel.app" ||
    hostname === "localhost" ||
    hostname === "127.0.0.1"
  )
}

export function createSlackConnectState(userId: string, secret: string) {
  const payload = Buffer.from(
    JSON.stringify({
      userId,
      expiresAt: Math.floor(Date.now() / 1000) + slackStateMaxAgeSeconds,
      nonce: randomBytes(32).toString("base64url"),
    })
  ).toString("base64url")
  const signature = createHmac("sha256", secret)
    .update(payload)
    .digest("base64url")
  return `${payload}.${signature}`
}

export function verifySlackConnectState(
  state: string | null,
  cookieState: string | undefined,
  userId: string,
  secret: string
) {
  if (
    !state ||
    !cookieState ||
    state.length > 2048 ||
    cookieState.length > 2048
  ) {
    return false
  }

  const [payload, signature, extra] = cookieState.split(".")
  if (!payload || !signature || extra) return false

  const expectedSignature = createHmac("sha256", secret)
    .update(payload)
    .digest("base64url")
  if (!safeEqual(signature, expectedSignature)) return false

  try {
    const decoded: unknown = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    )
    if (!isRecord(decoded)) return false
    const now = Math.floor(Date.now() / 1000)
    return (
      decoded.userId === userId &&
      typeof decoded.expiresAt === "number" &&
      decoded.expiresAt > now &&
      decoded.expiresAt <= now + slackStateMaxAgeSeconds &&
      typeof decoded.nonce === "string" &&
      decoded.nonce.length >= 32
    )
  } catch {
    return false
  }
}

export async function getSlackConnectionStatus(userId: string) {
  const [connection] = await db
    .select({
      encryptedTokens: slackConnections.encryptedTokens,
      connectedAt: slackConnections.connectedAt,
    })
    .from(slackConnections)
    .where(eq(slackConnections.userId, userId))
    .limit(1)

  return connection?.encryptedTokens
    ? { connectedAt: connection.connectedAt }
    : null
}

export async function isSlackConnected(userId: string) {
  return (await getSlackConnectionStatus(userId)) !== null
}

export async function disconnectSlack(userId: string) {
  await db.delete(slackConnections).where(eq(slackConnections.userId, userId))
}

export async function startSlackAuthorization(
  userId: string,
  requestUrl?: string
) {
  const config = getSlackOAuthConfig(requestUrl)
  if (!config) throw new Error("Slack MCP OAuth is not configured.")

  const guardedFetch = createGuardedFetch()
  let authorizationUrl: URL | undefined
  try {
    const result = await auth(
      createSlackOAuthProvider(userId, config, (url) => {
        authorizationUrl = url
      }),
      { serverUrl: slackMcpUrl, fetchFn: guardedFetch }
    )
    if (result === "AUTHORIZED") return null
    if (!authorizationUrl) {
      throw new Error("Slack did not return an authorization URL.")
    }
    return authorizationUrl
  } finally {
    await guardedFetch.close()
  }
}

export async function finishSlackAuthorization(
  userId: string,
  code: string,
  state: string,
  issuer: string | undefined,
  requestUrl?: string
) {
  const config = getSlackOAuthConfig(requestUrl)
  if (!config) throw new Error("Slack MCP OAuth is not configured.")

  const guardedFetch = createGuardedFetch()
  try {
    return await auth(createSlackOAuthProvider(userId, config), {
      serverUrl: slackMcpUrl,
      authorizationCode: code,
      callbackState: state,
      callbackIssuer: issuer,
      fetchFn: guardedFetch,
    })
  } finally {
    await guardedFetch.close()
  }
}

export async function createSlackMcpSession(
  userId: string,
  requestUrl?: string
) {
  const config = getSlackOAuthConfig(requestUrl)
  if (!config) throw new Error("Slack MCP OAuth is not configured.")

  const guardedFetch = createGuardedFetch()
  let client: MCPClient
  try {
    client = await createMCPClient({
      clientName: "chatbot-template",
      transport: {
        type: "http",
        url: slackMcpUrl,
        authProvider: createSlackOAuthProvider(userId, config),
        fetch: guardedFetch,
        redirect: "error",
      },
    })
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

function createSlackOAuthProvider(
  userId: string,
  config: SlackOAuthConfig,
  onAuthorizationUrl?: (url: URL) => void
): OAuthClientProvider {
  async function loadConnection() {
    const [connection] = await db
      .select()
      .from(slackConnections)
      .where(eq(slackConnections.userId, userId))
      .limit(1)
    return connection ?? null
  }

  async function savePatch(patch: SlackConnectionPatch) {
    await db
      .insert(slackConnections)
      .values({ userId, ...patch })
      .onConflictDoUpdate({
        target: slackConnections.userId,
        set: { ...patch, updatedAt: new Date() },
      })
  }

  function decryptJson<T>(value: string | null): T | undefined {
    if (!value) return undefined
    const parsed: unknown = JSON.parse(decryptSlackSecret(value, config.secret))
    return parsed as T
  }

  return {
    get redirectUrl() {
      return config.callbackUrl
    },
    get clientMetadata() {
      return {
        redirect_uris: [config.callbackUrl],
        application_type: "web" as const,
        token_endpoint_auth_method: "client_secret_post",
        grant_types: ["authorization_code", "refresh_token"],
        response_types: ["code"],
        client_name: "Chatbot Template",
      }
    },
    async clientInformation() {
      return {
        client_id: config.clientId,
        client_secret: config.clientSecret,
        issuer: slackAuthorizationServerUrl,
      }
    },
    async tokens() {
      const connection = await loadConnection()
      return decryptJson<OAuthTokens>(connection?.encryptedTokens ?? null)
    },
    async saveTokens(tokens) {
      await savePatch({
        encryptedTokens: encryptSlackSecret(
          JSON.stringify(tokens),
          config.secret
        ),
        tokensFingerprint: fingerprintTokens(tokens),
        connectedAt: new Date(),
      })
    },
    async authorizationServerInformation() {
      const connection = await loadConnection()
      return decryptJson<OAuthAuthorizationServerInformation>(
        connection?.encryptedAuthorizationServerInformation ?? null
      )
    },
    async saveAuthorizationServerInformation(information) {
      await savePatch({
        encryptedAuthorizationServerInformation: encryptSlackSecret(
          JSON.stringify(information),
          config.secret
        ),
      })
    },
    async saveCodeVerifier(codeVerifier) {
      await savePatch({
        encryptedCodeVerifier: encryptSlackSecret(codeVerifier, config.secret),
      })
    },
    async codeVerifier() {
      const verifier = (await loadConnection())?.encryptedCodeVerifier
      if (!verifier) {
        throw new Error("The Slack authorization verifier is missing.")
      }
      return decryptSlackSecret(verifier, config.secret)
    },
    async state() {
      return randomBytes(32).toString("base64url")
    },
    async saveState(state) {
      await savePatch({ oauthState: state })
    },
    async storedState() {
      return (await loadConnection())?.oauthState ?? undefined
    },
    redirectToAuthorization(authorizationUrl) {
      if (onAuthorizationUrl) {
        onAuthorizationUrl(authorizationUrl)
        return
      }
      throw new Error(
        "Slack authorization is required. Reconnect Slack in the Plugins panel."
      )
    },
    validateAuthorizationServerURL(serverUrl, authorizationServerUrl) {
      const server = new URL(serverUrl)
      const authorizationServer = new URL(authorizationServerUrl)
      if (
        server.origin !== slackAuthorizationServerUrl ||
        authorizationServer.origin !== slackAuthorizationServerUrl
      ) {
        throw new Error(
          "Slack returned an unexpected OAuth authorization server."
        )
      }
    },
    async validateResourceURL(serverUrl, resource) {
      const server = new URL(serverUrl)
      const selectedResource = new URL(resource ?? server)
      if (
        server.origin !== slackAuthorizationServerUrl ||
        selectedResource.origin !== slackAuthorizationServerUrl ||
        selectedResource.username ||
        selectedResource.password
      ) {
        throw new Error("Slack returned an unexpected OAuth resource URL.")
      }
      return selectedResource
    },
    async invalidateCredentials(scope, context) {
      if (scope === "all") {
        await db
          .delete(slackConnections)
          .where(eq(slackConnections.userId, userId))
        return
      }
      if (scope === "tokens") {
        const conditions = [
          eq(slackConnections.userId, userId),
          ...(context
            ? [
                eq(
                  slackConnections.tokensFingerprint,
                  fingerprintTokens(context.tokens)
                ),
              ]
            : []),
        ]
        await db
          .update(slackConnections)
          .set({
            encryptedTokens: null,
            tokensFingerprint: null,
            connectedAt: null,
            updatedAt: new Date(),
          })
          .where(and(...conditions))
        return
      }
      if (scope === "client") {
        await db
          .update(slackConnections)
          .set({
            encryptedAuthorizationServerInformation: null,
            updatedAt: new Date(),
          })
          .where(eq(slackConnections.userId, userId))
        return
      }
      await db
        .update(slackConnections)
        .set({
          encryptedCodeVerifier: null,
          oauthState: null,
          updatedAt: new Date(),
        })
        .where(eq(slackConnections.userId, userId))
    },
  }
}

function encryptSlackSecret(value: string, secret: string) {
  const iv = randomBytes(12)
  const cipher = createCipheriv(
    "aes-256-gcm",
    createHash("sha256").update(secret).digest(),
    iv
  )
  const ciphertext = Buffer.concat([
    cipher.update(value, "utf8"),
    cipher.final(),
  ])
  return [
    "v1",
    iv.toString("base64url"),
    cipher.getAuthTag().toString("base64url"),
    ciphertext.toString("base64url"),
  ].join(".")
}

function decryptSlackSecret(encryptedValue: string, secret: string) {
  const [version, encodedIv, encodedTag, encodedCiphertext, extra] =
    encryptedValue.split(".")
  if (
    version !== "v1" ||
    !encodedIv ||
    !encodedTag ||
    !encodedCiphertext ||
    extra
  ) {
    throw new Error("Stored Slack connection data is invalid.")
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
      "Unable to decrypt the stored Slack connection. Check BETTER_AUTH_SECRET."
    )
  }
}

function fingerprintTokens(tokens: OAuthTokens) {
  return createHash("sha256").update(JSON.stringify(tokens)).digest("base64url")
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
