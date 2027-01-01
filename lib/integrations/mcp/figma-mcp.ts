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
  type OAuthClientInformation,
  type OAuthClientProvider,
  type OAuthTokens,
} from "@ai-sdk/mcp"

import { db } from "@/db"
import { figmaConnections } from "@/db/schema"
import { validateFigmaOAuthAuthorizationServer } from "@/lib/integrations/mcp/figma-mcp-policy"
import { createResponseNormalizingFetch } from "@/lib/integrations/mcp/mcp-fetch"

export const figmaStateCookieName = "figma_connect_state"
export const figmaStateMaxAgeSeconds = 600
export const figmaMcpUrl = "https://mcp.figma.com/mcp"

type FigmaOAuthConfig = {
  callbackUrl: string
  appUrl: URL
  secret: string
}

type FigmaConnectionPatch = Partial<
  Pick<
    typeof figmaConnections.$inferInsert,
    | "encryptedTokens"
    | "tokensFingerprint"
    | "encryptedClientInformation"
    | "clientInformationDynamicallyRegistered"
    | "encryptedAuthorizationServerInformation"
    | "encryptedCodeVerifier"
    | "oauthState"
    | "connectedAt"
  >
>

export function getFigmaOAuthConfig(
  requestUrl?: string
): FigmaOAuthConfig | null {
  const secret = process.env.BETTER_AUTH_SECRET?.trim()
  const configuredUrl = process.env.BETTER_AUTH_URL?.trim()
  const appUrlValue = configuredUrl || requestUrl
  if (!secret || !appUrlValue) return null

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
        "/api/integrations/figma/callback",
        appUrl
      ).toString(),
      secret,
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

export function createFigmaConnectState(userId: string, secret: string) {
  const payload = Buffer.from(
    JSON.stringify({
      userId,
      expiresAt: Math.floor(Date.now() / 1000) + figmaStateMaxAgeSeconds,
      nonce: randomBytes(32).toString("base64url"),
    })
  ).toString("base64url")
  const signature = createHmac("sha256", secret)
    .update(payload)
    .digest("base64url")
  return `${payload}.${signature}`
}

export function verifyFigmaConnectState(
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
      decoded.expiresAt <= now + figmaStateMaxAgeSeconds &&
      typeof decoded.nonce === "string" &&
      decoded.nonce.length >= 32
    )
  } catch {
    return false
  }
}

export async function getFigmaConnectionStatus(userId: string) {
  const [connection] = await db
    .select({
      encryptedTokens: figmaConnections.encryptedTokens,
      connectedAt: figmaConnections.connectedAt,
    })
    .from(figmaConnections)
    .where(eq(figmaConnections.userId, userId))
    .limit(1)

  return connection?.encryptedTokens
    ? { connectedAt: connection.connectedAt }
    : null
}

export async function isFigmaConnected(userId: string) {
  return (await getFigmaConnectionStatus(userId)) !== null
}

export async function disconnectFigma(userId: string) {
  await db.delete(figmaConnections).where(eq(figmaConnections.userId, userId))
}

export async function startFigmaAuthorization(
  userId: string,
  requestUrl?: string
) {
  const config = getFigmaOAuthConfig(requestUrl)
  if (!config) throw new Error("Figma MCP OAuth is not configured.")

  const guardedFetch = createGuardedFetch()
  const fetchFn = createResponseNormalizingFetch(guardedFetch)
  let authorizationUrl: URL | undefined
  try {
    const result = await auth(
      createFigmaOAuthProvider(userId, config, (url) => {
        authorizationUrl = url
      }),
      {
        serverUrl: figmaMcpUrl,
        fetchFn,
      }
    )

    if (result === "AUTHORIZED") return null
    if (!authorizationUrl) {
      throw new Error("Figma did not return an authorization URL.")
    }
    return authorizationUrl
  } finally {
    await guardedFetch.close()
  }
}

export async function finishFigmaAuthorization(
  userId: string,
  code: string,
  state: string,
  issuer: string | undefined,
  requestUrl?: string
) {
  const config = getFigmaOAuthConfig(requestUrl)
  if (!config) throw new Error("Figma MCP OAuth is not configured.")

  const guardedFetch = createGuardedFetch()
  const fetchFn = createResponseNormalizingFetch(guardedFetch)
  try {
    return await auth(createFigmaOAuthProvider(userId, config), {
      serverUrl: figmaMcpUrl,
      authorizationCode: code,
      callbackState: state,
      callbackIssuer: issuer,
      fetchFn,
    })
  } finally {
    await guardedFetch.close()
  }
}

export async function createFigmaMcpSession(
  userId: string,
  requestUrl?: string
) {
  const config = getFigmaOAuthConfig(requestUrl)
  if (!config) throw new Error("Figma MCP OAuth is not configured.")

  const guardedFetch = createGuardedFetch()
  const fetchFn = createResponseNormalizingFetch(guardedFetch)
  let client: MCPClient
  try {
    client = await createMCPClient({
      clientName: "chatbot-template",
      transport: {
        type: "http",
        url: figmaMcpUrl,
        authProvider: createFigmaOAuthProvider(userId, config),
        fetch: fetchFn,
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

function createFigmaOAuthProvider(
  userId: string,
  config: FigmaOAuthConfig,
  onAuthorizationUrl?: (url: URL) => void
): OAuthClientProvider {
  async function loadConnection() {
    const [connection] = await db
      .select()
      .from(figmaConnections)
      .where(eq(figmaConnections.userId, userId))
      .limit(1)
    return connection ?? null
  }

  async function savePatch(patch: FigmaConnectionPatch) {
    await db
      .insert(figmaConnections)
      .values({ userId, ...patch })
      .onConflictDoUpdate({
        target: figmaConnections.userId,
        set: { ...patch, updatedAt: new Date() },
      })
  }

  function decryptJson<T>(value: string | null): T | undefined {
    if (!value) return undefined
    const parsed: unknown = JSON.parse(decryptFigmaSecret(value, config.secret))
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
    async tokens() {
      const connection = await loadConnection()
      return decryptJson<OAuthTokens>(connection?.encryptedTokens ?? null)
    },
    async saveTokens(tokens) {
      await savePatch({
        encryptedTokens: encryptFigmaSecret(
          JSON.stringify(tokens),
          config.secret
        ),
        tokensFingerprint: fingerprintTokens(tokens),
        connectedAt: new Date(),
      })
    },
    async clientInformation() {
      const connection = await loadConnection()
      return decryptJson<OAuthClientInformation>(
        connection?.encryptedClientInformation ?? null
      )
    },
    async saveClientInformation(clientInformation) {
      await savePatch({
        encryptedClientInformation: encryptFigmaSecret(
          JSON.stringify(clientInformation),
          config.secret
        ),
        clientInformationDynamicallyRegistered: true,
      })
    },
    async isClientInformationDynamicallyRegistered() {
      const connection = await loadConnection()
      return connection?.clientInformationDynamicallyRegistered ?? false
    },
    async authorizationServerInformation() {
      const connection = await loadConnection()
      return decryptJson<OAuthAuthorizationServerInformation>(
        connection?.encryptedAuthorizationServerInformation ?? null
      )
    },
    async saveAuthorizationServerInformation(information) {
      await savePatch({
        encryptedAuthorizationServerInformation: encryptFigmaSecret(
          JSON.stringify(information),
          config.secret
        ),
      })
    },
    async saveCodeVerifier(codeVerifier) {
      await savePatch({
        encryptedCodeVerifier: encryptFigmaSecret(codeVerifier, config.secret),
      })
    },
    async codeVerifier() {
      const verifier = (await loadConnection())?.encryptedCodeVerifier
      if (!verifier) {
        throw new Error("The Figma authorization verifier is missing.")
      }
      return decryptFigmaSecret(verifier, config.secret)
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
        "Figma authorization is required. Reconnect Figma in the Plugins panel."
      )
    },
    validateAuthorizationServerURL(serverUrl, authorizationServerUrl) {
      validateFigmaOAuthAuthorizationServer(serverUrl, authorizationServerUrl)
    },
    async validateResourceURL(serverUrl, resource) {
      const server = new URL(serverUrl)
      const selectedResource = new URL(resource ?? server)
      if (
        server.origin !== "https://mcp.figma.com" ||
        selectedResource.origin !== server.origin ||
        selectedResource.username ||
        selectedResource.password
      ) {
        throw new Error("Figma returned an unexpected OAuth resource URL.")
      }
      return selectedResource
    },
    async invalidateCredentials(scope, context) {
      if (scope === "all") {
        await db
          .delete(figmaConnections)
          .where(eq(figmaConnections.userId, userId))
        return
      }

      if (scope === "tokens") {
        const conditions = [
          eq(figmaConnections.userId, userId),
          ...(context
            ? [
                eq(
                  figmaConnections.tokensFingerprint,
                  fingerprintTokens(context.tokens)
                ),
              ]
            : []),
        ]
        await db
          .update(figmaConnections)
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
          .update(figmaConnections)
          .set({
            encryptedClientInformation: null,
            clientInformationDynamicallyRegistered: false,
            encryptedAuthorizationServerInformation: null,
            updatedAt: new Date(),
          })
          .where(eq(figmaConnections.userId, userId))
        return
      }

      await db
        .update(figmaConnections)
        .set({
          encryptedCodeVerifier: null,
          oauthState: null,
          updatedAt: new Date(),
        })
        .where(eq(figmaConnections.userId, userId))
    },
  }
}

function encryptFigmaSecret(value: string, secret: string) {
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

function decryptFigmaSecret(encryptedValue: string, secret: string) {
  const [version, encodedIv, encodedTag, encodedCiphertext, extra] =
    encryptedValue.split(".")
  if (
    version !== "v1" ||
    !encodedIv ||
    !encodedTag ||
    !encodedCiphertext ||
    extra
  ) {
    throw new Error("Stored Figma connection data is invalid.")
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
      "Unable to decrypt the stored Figma connection. Check BETTER_AUTH_SECRET."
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
