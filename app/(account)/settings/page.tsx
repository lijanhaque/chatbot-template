import type { Metadata } from "next"
import Link from "next/link"
import { headers } from "next/headers"

import { ThemeSelect } from "@/components/theme-select"
import { BillingPortalButton } from "@/components/billing-portal-button"
import { WorkspaceShell } from "@/components/workspace-shell"
import { getAccountUsage, ensureAccountRecords } from "@/lib/billing/account"
import { getSession } from "@/lib/auth/session"

export const metadata: Metadata = {
  title: "Settings | Vertix",
  description: "Manage your Vertix appearance, account, and usage.",
}

const formatNumber = new Intl.NumberFormat("en-US").format

export default async function SettingsPage() {
  const session = await getSession(await headers())
  let usage = null

  if (session) {
    await ensureAccountRecords(session.user.id)
    usage = await getAccountUsage(session.user.id)
  }

  return (
    <WorkspaceShell activeSection="settings">
      <section className="mx-auto w-full max-w-5xl px-5 py-8 sm:px-8 sm:py-12">
        <div className="mb-8 max-w-2xl">
          <h1 className="text-3xl font-semibold tracking-tight">Settings</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Adjust how Vertix looks and review your account.
          </p>
        </div>

        <div className="max-w-2xl divide-y border-y">
          <section className="flex flex-wrap items-center justify-between gap-4 py-5">
            <div>
              <h2 className="text-sm font-semibold">Appearance</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Choose a light, dark, or system-matched theme.
              </p>
            </div>
            <ThemeSelect />
          </section>

          <section className="py-5">
            <h2 className="text-sm font-semibold">Account</h2>
            {session ? (
              <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-muted-foreground">Name</dt>
                  <dd className="mt-1 font-medium">{session.user.name}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Email</dt>
                  <dd className="mt-1 font-medium break-all">
                    {session.user.email}
                  </dd>
                </div>
              </dl>
            ) : (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-muted-foreground">
                  Sign in to save and manage your conversations.
                </p>
                <Link
                  href="/login"
                  className="inline-flex h-9 items-center justify-center rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  Sign in
                </Link>
              </div>
            )}
          </section>

          {usage && (
            <section className="py-5">
              <h2 className="text-sm font-semibold">Plan and usage</h2>
              <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-sm font-medium">{usage.planName} plan</p>
                <p className="text-xs text-muted-foreground">
                  {formatNumber(usage.tokensUsed)} of{" "}
                  {formatNumber(usage.dailyTokenLimit)} tokens used today
                </p>
              </div>
              <div
                className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted"
                role="progressbar"
                aria-label="Daily tokens used"
                aria-valuemin={0}
                aria-valuemax={usage.dailyTokenLimit}
                aria-valuenow={Math.min(
                  usage.tokensUsed,
                  usage.dailyTokenLimit
                )}
              >
                <div
                  className="h-full rounded-full bg-primary"
                  style={{
                    width: `${Math.min(
                      100,
                      (usage.tokensUsed / usage.dailyTokenLimit) * 100
                    )}%`,
                  }}
                />
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                {formatNumber(usage.conversationsStartedToday)} of{" "}
                {formatNumber(usage.dailyConversationLimit)} new chats started
                today.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <Link
                  href="/pricing"
                  className="inline-flex h-9 items-center justify-center rounded-lg border px-3 text-sm font-medium transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  {usage.plan === "free" ? "Compare plans" : "View plans"}
                </Link>
                {usage.canManageBilling && (
                  <BillingPortalButton className="inline-flex h-9 items-center justify-center rounded-lg px-3 text-sm font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60" />
                )}
              </div>
            </section>
          )}

          {session && (
            <section className="flex flex-wrap items-center justify-between gap-3 py-5">
              <div>
                <h2 className="text-sm font-semibold">Connected tools</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Manage GitHub, Google, Gmail, Drive, Notion, Slack, and Figma
                  connections from the chat workspace.
                </p>
              </div>
              <Link
                href="/"
                className="text-sm font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
              >
                Open workspace
              </Link>
            </section>
          )}
        </div>
      </section>
    </WorkspaceShell>
  )
}
