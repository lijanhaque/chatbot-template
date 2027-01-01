import "server-only"

import { drizzleAdapter } from "@better-auth/drizzle-adapter"
import { betterAuth, type BetterAuthOptions } from "better-auth"

import { db } from "@/db"
import {
  account,
  authRateLimit,
  session,
  user,
  verification,
} from "@/db/schema"
import { sendAuthEmail } from "@/lib/auth/auth-email"

const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim()
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim()
const githubClientId = process.env.GITHUB_OAUTH_CLIENT_ID?.trim()
const githubClientSecret = process.env.GITHUB_OAUTH_CLIENT_SECRET?.trim()

const socialProviders: NonNullable<BetterAuthOptions["socialProviders"]> = {}

if (googleClientId && googleClientSecret) {
  socialProviders.google = {
    clientId: googleClientId,
    clientSecret: googleClientSecret,
  }
}

if (githubClientId && githubClientSecret) {
  socialProviders.github = {
    clientId: githubClientId,
    clientSecret: githubClientSecret,
  }
}

const secret = process.env.BETTER_AUTH_SECRET
const configuredBaseURL = process.env.BETTER_AUTH_URL?.trim()
let configuredOrigin: string | undefined

if (configuredBaseURL) {
  try {
    configuredOrigin = new URL(configuredBaseURL).origin
  } catch {
    throw new Error(
      "BETTER_AUTH_URL must be an absolute URL, for example https://app.example.com."
    )
  }
}

const baseURL = configuredOrigin ?? {
  allowedHosts: [
    "*.app.github.dev",
    "chatbot-template-ebon-zeta.vercel.app",
    "chatbot-template-beryl-three.vercel.app",
    "localhost:3000",
    "127.0.0.1:3000",
  ],
  protocol: "auto" as const,
}

if (!secret) {
  throw new Error(
    "BETTER_AUTH_SECRET is required to initialize authentication."
  )
}

export const auth = betterAuth({
  appName: "Vertix",
  baseURL,
  trustedOrigins: [
    ...(configuredOrigin ? [configuredOrigin] : []),
    "https://chatbot-template-ebon-zeta.vercel.app",
    "https://chatbot-template-beryl-three.vercel.app",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
  ],
  secret,
  advanced: {
    trustedProxyHeaders: true,
  },
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: { user, session, account, verification, rateLimit: authRateLimit },
  }),
  rateLimit: {
    enabled: true,
    storage: "database",
    window: 10,
    max: 100,
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
      "/sign-up/email": { window: 60, max: 5 },
      "/request-password-reset": { window: 60, max: 3 },
    },
  },
  socialProviders,
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    autoSignIn: true,
    revokeSessionsOnPasswordReset: true,
    resetPasswordTokenExpiresIn: 60 * 60,
    sendResetPassword: async ({ user: recipient, url }) => {
      await sendAuthEmail({
        to: recipient.email,
        subject: "Reset your Vertix password",
        preview: "Use the link below to choose a new password.",
        action: "Reset password",
        url,
      })
    },
  },
})
